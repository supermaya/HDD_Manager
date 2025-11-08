use crate::database::{self, AppState, Drive, Folder, File};
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use walkdir::{WalkDir, DirEntry};
use chrono::Utc;
use std::fs;
use anyhow::Result;

#[cfg(target_os = "windows")]
use std::os::windows::fs::MetadataExt;

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanProgress {
    pub current_path: String,
    pub files_scanned: usize,
    pub folders_scanned: usize,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DriveInfo {
    pub name: String,
    pub path: String,
    pub total_capacity: u64,
    pub available_capacity: u64,
}

fn get_file_extension(path: &Path) -> Option<String> {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|s| s.to_lowercase())
}

fn format_bytes(bytes: u64) -> String {
    const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB"];
    let mut size = bytes as f64;
    let mut unit_index = 0;

    while size >= 1024.0 && unit_index < UNITS.len() - 1 {
        size /= 1024.0;
        unit_index += 1;
    }

    format!("{:.2} {}", size, UNITS[unit_index])
}

#[cfg(target_os = "windows")]
fn get_drive_info(path: &str) -> Result<(u64, u64)> {
    // 간단한 버전: 실제 용량 대신 임시 값 반환
    // 나중에 Windows API로 교체 가능
    use std::fs;

    // 경로가 존재하는지 확인
    if std::path::Path::new(path).exists() {
        // 임시로 큰 값 반환 (추후 Windows API로 교체)
        Ok((1_000_000_000_000, 500_000_000_000)) // 1TB, 500GB 사용
    } else {
        Ok((0, 0))
    }
}

#[cfg(not(target_os = "windows"))]
fn get_drive_info(path: &str) -> Result<(u64, u64)> {
    // Unix 시스템용 대체 구현
    Ok((0, 0))
}

#[tauri::command]
pub async fn scan_drive(
    state: tauri::State<'_, AppState>,
    drive_path: String,
    drive_name: String,
) -> Result<String, String> {
    let db_path = state.db_path.clone();

    tokio::task::spawn_blocking(move || {
        scan_drive_internal(&db_path, &drive_path, &drive_name)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn scan_drive_internal(db_path: &str, drive_path: &str, drive_name: &str) -> Result<String, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    // 드라이브 정보 가져오기
    let (total_capacity, used_capacity) = get_drive_info(drive_path)
        .map_err(|e| format!("Failed to get drive info: {}", e))?;

    let mut total_folders = 0;
    let mut total_files = 0;

    // 트랜잭션 시작
    conn.execute("BEGIN TRANSACTION", []).map_err(|e| e.to_string())?;

    // 드라이브 정보 저장
    let drive = Drive {
        id: None,
        name: drive_name.to_string(),
        path: drive_path.to_string(),
        total_capacity: total_capacity as i64,
        used_capacity: used_capacity as i64,
        scan_date: Utc::now().to_rfc3339(),
        folder_count: 0,
        file_count: 0,
    };

    let drive_id = database::insert_drive(&conn, &drive).map_err(|e| e.to_string())?;

    // 기존 폴더 및 파일 삭제
    conn.execute("DELETE FROM folders WHERE drive_id = ?1", [drive_id])
        .map_err(|e| e.to_string())?;

    // 폴더 ID 캐시
    let mut folder_cache: std::collections::HashMap<PathBuf, i64> = std::collections::HashMap::new();

    // 루트 폴더 생성
    let root_folder = Folder {
        id: None,
        drive_id,
        path: drive_path.to_string(),
        parent_id: None,
        name: drive_name.to_string(),
        size: 0,
        file_count: 0,
        tags: None,
    };

    let root_folder_id = database::insert_folder(&conn, &root_folder).map_err(|e| e.to_string())?;
    folder_cache.insert(PathBuf::from(drive_path), root_folder_id);

    // 파일 시스템 순회
    for entry in WalkDir::new(drive_path)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let path = entry.path();

        if path == Path::new(drive_path) {
            continue;
        }

        let metadata = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };

        let relative_path = path.strip_prefix(drive_path)
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .to_string();

        if metadata.is_dir() {
            // 폴더 처리
            let parent_path = path.parent().unwrap_or(Path::new(drive_path));
            let parent_id = folder_cache.get(parent_path).copied();

            let folder = Folder {
                id: None,
                drive_id,
                path: path.to_string_lossy().to_string(),
                parent_id,
                name: path.file_name()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_string(),
                size: 0,
                file_count: 0,
                tags: None,
            };

            match database::insert_folder(&conn, &folder) {
                Ok(folder_id) => {
                    folder_cache.insert(path.to_path_buf(), folder_id);
                    total_folders += 1;
                }
                Err(_) => continue,
            }
        } else if metadata.is_file() {
            // 파일 처리
            let parent_path = path.parent().unwrap_or(Path::new(drive_path));

            if let Some(&folder_id) = folder_cache.get(parent_path) {
                let file = File {
                    id: None,
                    folder_id,
                    name: path.file_name()
                        .unwrap_or_default()
                        .to_string_lossy()
                        .to_string(),
                    extension: get_file_extension(path),
                    size: metadata.len() as i64,
                    modified_date: metadata.modified()
                        .ok()
                        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| {
                            let datetime = chrono::DateTime::<Utc>::from(
                                std::time::UNIX_EPOCH + d
                            );
                            datetime.to_rfc3339()
                        })
                        .unwrap_or_else(|| Utc::now().to_rfc3339()),
                };

                match database::insert_file(&conn, &file) {
                    Ok(_) => total_files += 1,
                    Err(_) => continue,
                }

                // 폴더 크기 및 파일 카운트 업데이트
                let _ = conn.execute(
                    "UPDATE folders SET size = size + ?1, file_count = file_count + 1 WHERE id = ?2",
                    [file.size, folder_id],
                );
            }
        }
    }

    // 드라이브 통계 업데이트
    conn.execute(
        "UPDATE drives SET folder_count = ?1, file_count = ?2 WHERE id = ?3",
        [total_folders, total_files, drive_id],
    )
    .map_err(|e| e.to_string())?;

    // 트랜잭션 커밋
    conn.execute("COMMIT", []).map_err(|e| e.to_string())?;

    Ok(format!(
        "스캔 완료: {} 폴더, {} 파일",
        total_folders, total_files
    ))
}

#[tauri::command]
pub fn get_drives(state: tauri::State<AppState>) -> Result<Vec<Drive>, String> {
    let conn = Connection::open(&state.db_path).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, name, path, total_capacity, used_capacity, scan_date, folder_count, file_count FROM drives ORDER BY scan_date DESC")
        .map_err(|e| e.to_string())?;

    let drives = stmt
        .query_map([], |row| {
            Ok(Drive {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                path: row.get(2)?,
                total_capacity: row.get(3)?,
                used_capacity: row.get(4)?,
                scan_date: row.get(5)?,
                folder_count: row.get(6)?,
                file_count: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(drives)
}

#[tauri::command]
pub fn get_drive_details(
    state: tauri::State<AppState>,
    drive_id: i64,
) -> Result<Option<Drive>, String> {
    let conn = Connection::open(&state.db_path).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, name, path, total_capacity, used_capacity, scan_date, folder_count, file_count FROM drives WHERE id = ?1")
        .map_err(|e| e.to_string())?;

    let drive = stmt
        .query_row([drive_id], |row| {
            Ok(Drive {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                path: row.get(2)?,
                total_capacity: row.get(3)?,
                used_capacity: row.get(4)?,
                scan_date: row.get(5)?,
                folder_count: row.get(6)?,
                file_count: row.get(7)?,
            })
        })
        .optional()
        .map_err(|e| e.to_string())?;

    Ok(drive)
}
