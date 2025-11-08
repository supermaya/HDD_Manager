use crate::database::{AppState, Tag, insert_tag};
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use reqwest;
use anyhow::Result;

#[derive(Debug, Serialize, Deserialize)]
pub struct GPTRequest {
    pub model: String,
    pub messages: Vec<GPTMessage>,
    pub temperature: f64,
    pub max_tokens: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GPTMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GPTResponse {
    pub id: String,
    pub object: String,
    pub created: u64,
    pub model: String,
    pub choices: Vec<GPTChoice>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GPTChoice {
    pub index: u32,
    pub message: GPTMessage,
    pub finish_reason: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TagSuggestion {
    pub tags: Vec<String>,
    pub category: String,
    pub description: String,
}

/// OpenAI API를 호출하여 폴더에 대한 태그 제안
async fn call_openai_api(
    api_key: &str,
    folder_name: &str,
    file_list: &[String],
) -> Result<String> {
    let client = reqwest::Client::new();

    let file_list_str = if file_list.len() > 20 {
        format!(
            "{}... ({} files total)",
            file_list[..20].join(", "),
            file_list.len()
        )
    } else {
        file_list.join(", ")
    };

    let prompt = format!(
        "다음 폴더의 이름과 포함된 파일 목록을 분석하여 적절한 태그 3-5개를 제안해주세요.\n\n\
        폴더명: {}\n\
        파일 목록: {}\n\n\
        응답은 다음 JSON 형식으로 제공해주세요:\n\
        {{\n  \
          \"tags\": [\"태그1\", \"태그2\", \"태그3\"],\n  \
          \"category\": \"카테고리명\",\n  \
          \"description\": \"폴더 설명\"\n\
        }}",
        folder_name, file_list_str
    );

    let request = GPTRequest {
        model: "gpt-3.5-turbo".to_string(),
        messages: vec![
            GPTMessage {
                role: "system".to_string(),
                content: "당신은 파일 시스템 관리 전문가입니다. 폴더와 파일 이름을 분석하여 적절한 태그와 카테고리를 제안합니다.".to_string(),
            },
            GPTMessage {
                role: "user".to_string(),
                content: prompt,
            },
        ],
        temperature: 0.7,
        max_tokens: 500,
    };

    let response = client
        .post("https://api.openai.com/v1/chat/completions")
        .header("Authorization", format!("Bearer {}", api_key))
        .header("Content-Type", "application/json")
        .json(&request)
        .send()
        .await?;

    if !response.status().is_success() {
        let error_text = response.text().await?;
        return Err(anyhow::anyhow!("OpenAI API error: {}", error_text));
    }

    let gpt_response: GPTResponse = response.json().await?;

    if let Some(choice) = gpt_response.choices.first() {
        Ok(choice.message.content.clone())
    } else {
        Err(anyhow::anyhow!("No response from OpenAI"))
    }
}

#[tauri::command]
pub async fn generate_tags_for_folder(
    state: tauri::State<'_, AppState>,
    folder_id: i64,
    api_key: String,
) -> Result<TagSuggestion, String> {
    let db_path = state.db_path.clone();

    tokio::task::spawn_blocking(move || {
        generate_tags_internal(&db_path, folder_id, &api_key)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn generate_tags_internal(
    db_path: &str,
    folder_id: i64,
    api_key: &str,
) -> Result<TagSuggestion, String> {
    let runtime = tokio::runtime::Runtime::new().map_err(|e| e.to_string())?;

    runtime.block_on(async {
        let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

        // 폴더 정보 가져오기
        let folder_name: String = conn
            .query_row(
                "SELECT name FROM folders WHERE id = ?1",
                [folder_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        // 폴더의 파일 목록 가져오기 (최대 50개)
        let mut stmt = conn
            .prepare("SELECT name FROM files WHERE folder_id = ?1 LIMIT 50")
            .map_err(|e| e.to_string())?;

        let file_list: Vec<String> = stmt
            .query_map([folder_id], |row| row.get(0))
            .map_err(|e| e.to_string())?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(|e| e.to_string())?;

        // OpenAI API 호출
        let response = call_openai_api(api_key, &folder_name, &file_list)
            .await
            .map_err(|e| format!("GPT API error: {}", e))?;

        // JSON 파싱
        let suggestion: TagSuggestion = serde_json::from_str(&response)
            .map_err(|e| format!("Failed to parse GPT response: {}. Response: {}", e, response))?;

        // 태그를 데이터베이스에 저장
        for tag_name in &suggestion.tags {
            let tag = Tag {
                id: None,
                name: tag_name.clone(),
                color: generate_random_color(),
                auto_generated: true,
            };

            let _ = insert_tag(&conn, &tag);
        }

        // 폴더에 태그 적용
        let tags_json = serde_json::to_string(&suggestion.tags)
            .map_err(|e| format!("Failed to serialize tags: {}", e))?;

        conn.execute(
            "UPDATE folders SET tags = ?1 WHERE id = ?2",
            [tags_json, folder_id.to_string()],
        )
        .map_err(|e| e.to_string())?;

        Ok(suggestion)
    })
}

/// 랜덤 색상 생성 (태그용)
fn generate_random_color() -> String {
    let colors = vec![
        "#3B82F6", // blue
        "#10B981", // green
        "#F59E0B", // amber
        "#EF4444", // red
        "#8B5CF6", // purple
        "#EC4899", // pink
        "#14B8A6", // teal
        "#F97316", // orange
    ];

    let index = (std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs() as usize)
        % colors.len();

    colors[index].to_string()
}
