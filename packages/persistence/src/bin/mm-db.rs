fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.len() != 1 {
        eprintln!("Usage: mm-db <status|migrate|seed|reset>");
        std::process::exit(1);
    }
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    match military_management_persistence::development::run(&root, &args[0]) {
        Ok(message) => println!("{message}"),
        Err(error) => {
            eprintln!("Database command failed: {error}");
            std::process::exit(1);
        }
    }
}
