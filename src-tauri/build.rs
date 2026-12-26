fn main() {
    // tauri-build doesn't watch the icons: without this, a new icon keeps the old one inside the .exe.
    println!("cargo:rerun-if-changed=icons");
    tauri_build::build()
}
