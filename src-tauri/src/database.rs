use rusqlite::{Connection, Result, params};
use serde::{Deserialize, Serialize};
use std::path::Path;
use chrono::{DateTime, Utc};

#[derive(Clone)]
pub struct AppState {
    pub db_path: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Drive {
    pub id: Option<i64>,
    pub name: String,
    pub path: String,
    pub total_capacity: i64,
    pub used_capacity: i64,
    pub scan_date: String,
    pub folder_count: i64,
    pub file_count: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Folder {
    pub id: Option<i64>,
    pub drive_id: i64,
    pub path: String,
    pub parent_id: Option<i64>,
    pub name: String,
    pub size: i64,
    pub file_count: i64,
    pub tags: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct File {
    pub id: Option<i64>,
    pub folder_id: i64,
    pub name: String,
    pub extension: Option<String>,
    pub size: i64,
    pub modified_date: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Tag {
    pub id: Option<i64>,
    pub name: String,
    pub color: String,
    pub auto_generated: bool,
}

pub fn init_database(db_path: &Path) -> Result<()> {
    let conn = Connection::open(db_path)?;

    // Drives 테이블
    conn.execute(
        "CREATE TABLE IF NOT EXISTS drives (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            path TEXT NOT NULL UNIQUE,
            total_capacity INTEGER NOT NULL,
            used_capacity INTEGER NOT NULL,
            scan_date TEXT NOT NULL,
            folder_count INTEGER NOT NULL DEFAULT 0,
            file_count INTEGER NOT NULL DEFAULT 0
        )",
        [],
    )?;

    // Folders 테이블
    conn.execute(
        "CREATE TABLE IF NOT EXISTS folders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            drive_id INTEGER NOT NULL,
            path TEXT NOT NULL,
            parent_id INTEGER,
            name TEXT NOT NULL,
            size INTEGER NOT NULL DEFAULT 0,
            file_count INTEGER NOT NULL DEFAULT 0,
            tags TEXT,
            FOREIGN KEY (drive_id) REFERENCES drives (id) ON DELETE CASCADE,
            FOREIGN KEY (parent_id) REFERENCES folders (id) ON DELETE CASCADE,
            UNIQUE(drive_id, path)
        )",
        [],
    )?;

    // Files 테이블
    conn.execute(
        "CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            folder_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            extension TEXT,
            size INTEGER NOT NULL,
            modified_date TEXT NOT NULL,
            FOREIGN KEY (folder_id) REFERENCES folders (id) ON DELETE CASCADE
        )",
        [],
    )?;

    // Tags 테이블
    conn.execute(
        "CREATE TABLE IF NOT EXISTS tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            color TEXT NOT NULL,
            auto_generated INTEGER NOT NULL DEFAULT 0
        )",
        [],
    )?;

    // 인덱스 생성
    conn.execute("CREATE INDEX IF NOT EXISTS idx_folders_drive_id ON folders(drive_id)", [])?;
    conn.execute("CREATE INDEX IF NOT EXISTS idx_folders_parent_id ON folders(parent_id)", [])?;
    conn.execute("CREATE INDEX IF NOT EXISTS idx_files_folder_id ON files(folder_id)", [])?;
    conn.execute("CREATE INDEX IF NOT EXISTS idx_files_name ON files(name)", [])?;
    conn.execute("CREATE INDEX IF NOT EXISTS idx_folders_name ON folders(name)", [])?;

    Ok(())
}

fn get_connection(state: &AppState) -> Result<Connection> {
    Connection::open(&state.db_path)
}

#[tauri::command]
pub fn search_files(
    state: tauri::State<AppState>,
    query: String,
    drive_id: Option<i64>,
) -> Result<Vec<(File, String, String)>, String> {
    let conn = get_connection(&state).map_err(|e| e.to_string())?;

    let mut sql = "SELECT f.id, f.folder_id, f.name, f.extension, f.size, f.modified_date,
                         fo.path as folder_path, d.name as drive_name
                   FROM files f
                   JOIN folders fo ON f.folder_id = fo.id
                   JOIN drives d ON fo.drive_id = d.id
                   WHERE f.name LIKE ?1".to_string();

    if let Some(did) = drive_id {
        sql.push_str(&format!(" AND d.id = {}", did));
    }

    sql.push_str(" LIMIT 1000");

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let search_pattern = format!("%{}%", query);

    let results = stmt
        .query_map(params![search_pattern], |row| {
            Ok((
                File {
                    id: Some(row.get(0)?),
                    folder_id: row.get(1)?,
                    name: row.get(2)?,
                    extension: row.get(3)?,
                    size: row.get(4)?,
                    modified_date: row.get(5)?,
                },
                row.get::<_, String>(6)?,  // folder_path
                row.get::<_, String>(7)?,  // drive_name
            ))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(results)
}

#[tauri::command]
pub fn search_folders(
    state: tauri::State<AppState>,
    query: String,
    drive_id: Option<i64>,
) -> Result<Vec<(Folder, String)>, String> {
    let conn = get_connection(&state).map_err(|e| e.to_string())?;

    let mut sql = "SELECT f.id, f.drive_id, f.path, f.parent_id, f.name, f.size, f.file_count, f.tags,
                         d.name as drive_name
                   FROM folders f
                   JOIN drives d ON f.drive_id = d.id
                   WHERE f.name LIKE ?1".to_string();

    if let Some(did) = drive_id {
        sql.push_str(&format!(" AND d.id = {}", did));
    }

    sql.push_str(" LIMIT 1000");

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let search_pattern = format!("%{}%", query);

    let results = stmt
        .query_map(params![search_pattern], |row| {
            Ok((
                Folder {
                    id: Some(row.get(0)?),
                    drive_id: row.get(1)?,
                    path: row.get(2)?,
                    parent_id: row.get(3)?,
                    name: row.get(4)?,
                    size: row.get(5)?,
                    file_count: row.get(6)?,
                    tags: row.get(7)?,
                },
                row.get::<_, String>(8)?,  // drive_name
            ))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(results)
}

#[tauri::command]
pub fn get_all_tags(state: tauri::State<AppState>) -> Result<Vec<Tag>, String> {
    let conn = get_connection(&state).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, name, color, auto_generated FROM tags ORDER BY name")
        .map_err(|e| e.to_string())?;

    let tags = stmt
        .query_map([], |row| {
            Ok(Tag {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                color: row.get(2)?,
                auto_generated: row.get::<_, i32>(3)? != 0,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(tags)
}

#[tauri::command]
pub fn update_folder_tags(
    state: tauri::State<AppState>,
    folder_id: i64,
    tags: String,
) -> Result<(), String> {
    let conn = get_connection(&state).map_err(|e| e.to_string())?;

    conn.execute(
        "UPDATE folders SET tags = ?1 WHERE id = ?2",
        params![tags, folder_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn delete_drive(state: tauri::State<AppState>, drive_id: i64) -> Result<(), String> {
    let conn = get_connection(&state).map_err(|e| e.to_string())?;

    conn.execute("DELETE FROM drives WHERE id = ?1", params![drive_id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

pub fn insert_drive(conn: &Connection, drive: &Drive) -> Result<i64> {
    conn.execute(
        "INSERT INTO drives (name, path, total_capacity, used_capacity, scan_date, folder_count, file_count)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT(path) DO UPDATE SET
            name = excluded.name,
            total_capacity = excluded.total_capacity,
            used_capacity = excluded.used_capacity,
            scan_date = excluded.scan_date,
            folder_count = excluded.folder_count,
            file_count = excluded.file_count",
        params![
            drive.name,
            drive.path,
            drive.total_capacity,
            drive.used_capacity,
            drive.scan_date,
            drive.folder_count,
            drive.file_count,
        ],
    )?;

    Ok(conn.last_insert_rowid())
}

pub fn insert_folder(conn: &Connection, folder: &Folder) -> Result<i64> {
    conn.execute(
        "INSERT INTO folders (drive_id, path, parent_id, name, size, file_count, tags)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT(drive_id, path) DO UPDATE SET
            parent_id = excluded.parent_id,
            name = excluded.name,
            size = excluded.size,
            file_count = excluded.file_count",
        params![
            folder.drive_id,
            folder.path,
            folder.parent_id,
            folder.name,
            folder.size,
            folder.file_count,
            folder.tags,
        ],
    )?;

    let folder_id = conn.last_insert_rowid();
    Ok(folder_id)
}

pub fn insert_file(conn: &Connection, file: &File) -> Result<i64> {
    conn.execute(
        "INSERT INTO files (folder_id, name, extension, size, modified_date)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![
            file.folder_id,
            file.name,
            file.extension,
            file.size,
            file.modified_date,
        ],
    )?;

    Ok(conn.last_insert_rowid())
}

pub fn insert_tag(conn: &Connection, tag: &Tag) -> Result<i64> {
    conn.execute(
        "INSERT INTO tags (name, color, auto_generated)
         VALUES (?1, ?2, ?3)
         ON CONFLICT(name) DO UPDATE SET
            color = excluded.color,
            auto_generated = excluded.auto_generated",
        params![tag.name, tag.color, tag.auto_generated as i32],
    )?;

    Ok(conn.last_insert_rowid())
}
