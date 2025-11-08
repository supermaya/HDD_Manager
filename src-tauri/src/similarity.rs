use crate::database::{AppState, Folder};
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Serialize, Deserialize)]
pub struct SimilarFolder {
    pub folder1: Folder,
    pub folder2: Folder,
    pub similarity_score: f64,
    pub common_files: usize,
    pub total_files: usize,
    pub drive1_name: String,
    pub drive2_name: String,
}

/// Jaccard similarity 계산
/// 두 집합의 교집합 크기 / 합집합 크기
fn jaccard_similarity(set1: &HashSet<String>, set2: &HashSet<String>) -> f64 {
    if set1.is_empty() && set2.is_empty() {
        return 1.0;
    }

    let intersection = set1.intersection(set2).count();
    let union = set1.union(set2).count();

    if union == 0 {
        0.0
    } else {
        intersection as f64 / union as f64
    }
}

/// Levenshtein distance를 이용한 문자열 유사도
fn levenshtein_distance(s1: &str, s2: &str) -> usize {
    let len1 = s1.chars().count();
    let len2 = s2.chars().count();

    if len1 == 0 {
        return len2;
    }
    if len2 == 0 {
        return len1;
    }

    let mut matrix = vec![vec![0; len2 + 1]; len1 + 1];

    for i in 0..=len1 {
        matrix[i][0] = i;
    }
    for j in 0..=len2 {
        matrix[0][j] = j;
    }

    let s1_chars: Vec<char> = s1.chars().collect();
    let s2_chars: Vec<char> = s2.chars().collect();

    for i in 1..=len1 {
        for j in 1..=len2 {
            let cost = if s1_chars[i - 1] == s2_chars[j - 1] { 0 } else { 1 };

            matrix[i][j] = std::cmp::min(
                std::cmp::min(
                    matrix[i - 1][j] + 1,      // deletion
                    matrix[i][j - 1] + 1,      // insertion
                ),
                matrix[i - 1][j - 1] + cost,   // substitution
            );
        }
    }

    matrix[len1][len2]
}

fn string_similarity(s1: &str, s2: &str) -> f64 {
    let max_len = std::cmp::max(s1.len(), s2.len());
    if max_len == 0 {
        return 1.0;
    }

    let distance = levenshtein_distance(s1, s2);
    1.0 - (distance as f64 / max_len as f64)
}

#[tauri::command]
pub async fn find_similar_folders(
    state: tauri::State<'_, AppState>,
    min_similarity: f64,
    min_files: usize,
) -> Result<Vec<SimilarFolder>, String> {
    let db_path = state.db_path.clone();

    tokio::task::spawn_blocking(move || {
        find_similar_folders_internal(&db_path, min_similarity, min_files)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn find_similar_folders_internal(
    db_path: &str,
    min_similarity: f64,
    min_files: usize,
) -> Result<Vec<SimilarFolder>, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    // 모든 폴더와 해당 파일 목록 가져오기
    let mut stmt = conn
        .prepare(
            "SELECT f.id, f.drive_id, f.path, f.parent_id, f.name, f.size, f.file_count, f.tags,
                    d.name as drive_name
             FROM folders f
             JOIN drives d ON f.drive_id = d.id
             WHERE f.file_count >= ?1",
        )
        .map_err(|e| e.to_string())?;

    let folders: Vec<(Folder, String)> = stmt
        .query_map([min_files], |row| {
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
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    // 각 폴더의 파일 이름 집합 가져오기
    let mut folder_files: HashMap<i64, HashSet<String>> = HashMap::new();

    for (folder, _) in &folders {
        if let Some(folder_id) = folder.id {
            let mut file_stmt = conn
                .prepare("SELECT name FROM files WHERE folder_id = ?1")
                .map_err(|e| e.to_string())?;

            let files: HashSet<String> = file_stmt
                .query_map([folder_id], |row| row.get(0))
                .map_err(|e| e.to_string())?
                .collect::<rusqlite::Result<HashSet<_>>>()
                .map_err(|e| e.to_string())?;

            folder_files.insert(folder_id, files);
        }
    }

    // 유사도 계산
    let mut similar_folders = Vec::new();

    for i in 0..folders.len() {
        for j in (i + 1)..folders.len() {
            let (folder1, drive1_name) = &folders[i];
            let (folder2, drive2_name) = &folders[j];

            // 같은 드라이브는 제외
            if folder1.drive_id == folder2.drive_id {
                continue;
            }

            if let (Some(id1), Some(id2)) = (folder1.id, folder2.id) {
                if let (Some(files1), Some(files2)) = (folder_files.get(&id1), folder_files.get(&id2)) {
                    // Jaccard similarity로 파일 유사도 계산
                    let file_similarity = jaccard_similarity(files1, files2);

                    // 폴더 이름 유사도 계산
                    let name_similarity = string_similarity(&folder1.name, &folder2.name);

                    // 가중 평균 (파일 유사도 70%, 이름 유사도 30%)
                    let total_similarity = file_similarity * 0.7 + name_similarity * 0.3;

                    if total_similarity >= min_similarity {
                        let common_files = files1.intersection(files2).count();
                        let total_files = files1.union(files2).count();

                        similar_folders.push(SimilarFolder {
                            folder1: folder1.clone(),
                            folder2: folder2.clone(),
                            similarity_score: total_similarity,
                            common_files,
                            total_files,
                            drive1_name: drive1_name.clone(),
                            drive2_name: drive2_name.clone(),
                        });
                    }
                }
            }
        }
    }

    // 유사도 높은 순으로 정렬
    similar_folders.sort_by(|a, b| {
        b.similarity_score
            .partial_cmp(&a.similarity_score)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    // 상위 100개만 반환
    similar_folders.truncate(100);

    Ok(similar_folders)
}
