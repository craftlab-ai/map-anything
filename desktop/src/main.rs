use std::fs;
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::thread;

use serde_json::{json, Value};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoop};
use tao::window::WindowBuilder;
use tiny_http::{Header, Method, Response, Server, StatusCode};
use wry::WebViewBuilder;

fn resolve_workspace_root() -> PathBuf {
    let mut candidates = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        if let Some(exe_dir) = exe.parent() {
            for anc in exe_dir.ancestors() {
                candidates.push(anc.to_path_buf());
            }
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        for anc in cwd.ancestors() {
            candidates.push(anc.to_path_buf());
        }
    }
    for dir in &candidates {
        if dir.join("app").join("index.html").exists() && dir.join("maps").exists() {
            return dir.clone();
        }
    }
    for dir in &candidates {
        if dir.join("maps").exists() {
            return dir.clone();
        }
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn embedded_app_file(rel: &str) -> Option<(&'static str, &'static str)> {
    match rel {
        "index.html" => Some((include_str!("../../app/index.html"), "text/html; charset=utf-8")),
        "styles.css" => Some((include_str!("../../app/styles.css"), "text/css; charset=utf-8")),
        "app.js" => Some((include_str!("../../app/app.js"), "application/javascript; charset=utf-8")),
        "graph-renderer.js" => Some((include_str!("../../app/graph-renderer.js"), "application/javascript; charset=utf-8")),
        "widgets.js" => Some((include_str!("../../app/widgets.js"), "application/javascript; charset=utf-8")),
        "creator.js" => Some((include_str!("../../app/creator.js"), "application/javascript; charset=utf-8")),
        _ => None,
    }
}

fn load_all_maps(maps_dir: &Path) -> Vec<Value> {
    let mut maps = Vec::new();
    if let Ok(entries) = fs::read_dir(maps_dir) {
        for entry in entries.flatten() {
            let path = entry.path().join("map.json");
            if path.is_file() {
                if let Ok(raw) = fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<Value>(&raw) {
                        maps.push(val);
                    }
                }
            }
        }
    }
    if maps.is_empty() {
        for raw in [
            include_str!("../../maps/programming-logic/map.json"),
            include_str!("../../maps/clear-writing/map.json"),
            include_str!("../../maps/comma-mastery/map.json"),
            include_str!("../../maps/sql-basics-to-joins/map.json"),
            include_str!("../../maps/git-and-github/map.json"),
            include_str!("../../maps/personal-finance/map.json"),
            include_str!("../../maps/banking-fraud-detection/map.json"),
        ] {
            if let Ok(val) = serde_json::from_str::<Value>(raw) {
                maps.push(val);
            }
        }
    }
    maps
}

fn content_type_for(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        _ => "application/octet-stream",
    }
}

fn json_response(status: u16, body: String) -> Response<Cursor<Vec<u8>>> {
    let header = Header::from_bytes(&b"Content-Type"[..], &b"application/json; charset=utf-8"[..]).unwrap();
    Response::from_string(body)
        .with_status_code(StatusCode(status))
        .with_header(header)
}

fn spawn_local_server(root: PathBuf) -> u16 {
    let server = Server::http("127.0.0.1:0").expect("Failed to bind local server");
    let port = server.server_addr().to_ip().map(|a| a.port()).unwrap_or(4174);

    thread::spawn(move || {
        let app_dir = root.join("app");
        let maps_dir = root.join("maps");

        for mut req in server.incoming_requests() {
            let url_path = req.url().split('?').next().unwrap_or("/");

            if url_path == "/api/maps" && *req.method() == Method::Get {
                let maps = load_all_maps(&maps_dir);
                let _ = req.respond(json_response(200, json!({ "maps": maps }).to_string()));
                continue;
            }

            if url_path == "/api/maps" && *req.method() == Method::Post {
                let mut body = String::new();
                if req.as_reader().read_to_string(&mut body).is_err() {
                    let _ = req.respond(json_response(400, json!({ "error": "Invalid body" }).to_string()));
                    continue;
                }
                match serde_json::from_str::<Value>(&body) {
                    Ok(data) => {
                        let id = data.get("id").and_then(|v| v.as_str()).unwrap_or("");
                        let valid_id = !id.is_empty()
                            && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
                        let has_nodes = data.get("nodes").and_then(|v| v.as_array()).is_some();

                        if !valid_id || !has_nodes {
                            let _ = req.respond(json_response(400, json!({ "error": "Invalid map payload" }).to_string()));
                            continue;
                        }
                        let target_dir = maps_dir.join(id);
                        let _ = fs::create_dir_all(&target_dir);
                        let pretty = serde_json::to_string_pretty(&data).unwrap_or(body);
                        let _ = fs::write(target_dir.join("map.json"), pretty);
                        let _ = req.respond(json_response(201, json!({ "saved": id }).to_string()));
                    }
                    Err(err) => {
                        let _ = req.respond(json_response(400, json!({ "error": err.to_string() }).to_string()));
                    }
                }
                continue;
            }

            let rel = if url_path == "/" { "index.html" } else { url_path.trim_start_matches('/') };
            if rel.contains("..") {
                let _ = req.respond(Response::from_string("Forbidden").with_status_code(StatusCode(403)));
                continue;
            }
            let file_path = app_dir.join(rel);
            if file_path.is_file() {
                if let Ok(bytes) = fs::read(&file_path) {
                    let header = Header::from_bytes(&b"Content-Type"[..], content_type_for(&file_path).as_bytes()).unwrap();
                    let _ = req.respond(Response::from_data(bytes).with_header(header));
                    continue;
                }
            }
            if let Some((content, mime)) = embedded_app_file(rel) {
                let header = Header::from_bytes(&b"Content-Type"[..], mime.as_bytes()).unwrap();
                let _ = req.respond(Response::from_string(content).with_header(header));
                continue;
            }
            let _ = req.respond(Response::from_string("Not found").with_status_code(StatusCode(404)));
        }
    });

    port
}

fn main() -> wry::Result<()> {
    let root = resolve_workspace_root();
    let port = spawn_local_server(root);
    let url = format!("http://127.0.0.1:{port}");

    let event_loop = EventLoop::new();
    let window = WindowBuilder::new()
        .with_title("Map-Anything — Learn Anything")
        .with_inner_size(tao::dpi::LogicalSize::new(1320.0, 840.0))
        .build(&event_loop)
        .expect("Failed to create desktop window");

    let _webview = WebViewBuilder::new()
        .with_url(&url)
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *control_flow = ControlFlow::Exit;
        }
    });
}
