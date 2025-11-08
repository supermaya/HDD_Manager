import { invoke } from '@tauri-apps/api/tauri'
import { open } from '@tauri-apps/api/dialog'
import type {
  Drive,
  FileSearchResult,
  FolderSearchResult,
  Tag,
  SimilarFolder,
  TagSuggestion,
} from '../types'

// Scanner APIs
export async function scanDrive(drivePath: string, driveName: string): Promise<string> {
  return await invoke('scan_drive', { drivePath, driveName })
}

export async function getDrives(): Promise<Drive[]> {
  return await invoke('get_drives')
}

export async function getDriveDetails(driveId: number): Promise<Drive | null> {
  return await invoke('get_drive_details', { driveId })
}

export async function deleteDrive(driveId: number): Promise<void> {
  return await invoke('delete_drive', { driveId })
}

// Search APIs
export async function searchFiles(
  query: string,
  driveId?: number
): Promise<FileSearchResult[]> {
  return await invoke('search_files', { query, driveId })
}

export async function searchFolders(
  query: string,
  driveId?: number
): Promise<FolderSearchResult[]> {
  return await invoke('search_folders', { query, driveId })
}

// Tag APIs
export async function getAllTags(): Promise<Tag[]> {
  return await invoke('get_all_tags')
}

export async function updateFolderTags(folderId: number, tags: string): Promise<void> {
  return await invoke('update_folder_tags', { folderId, tags })
}

// Similarity APIs
export async function findSimilarFolders(
  minSimilarity: number,
  minFiles: number
): Promise<SimilarFolder[]> {
  return await invoke('find_similar_folders', { minSimilarity, minFiles })
}

// GPT APIs
export async function generateTagsForFolder(
  folderId: number,
  apiKey: string
): Promise<TagSuggestion> {
  return await invoke('generate_tags_for_folder', { folderId, apiKey })
}

// Dialog APIs
export async function selectFolder(): Promise<string | null> {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
    })

    // open() returns string | string[] | null
    // When multiple: false, it returns string | null
    if (typeof selected === 'string') {
      return selected
    }

    return null
  } catch (error) {
    console.error('Error opening folder dialog:', error)
    throw new Error(`폴더 선택 중 오류가 발생했습니다: ${error}`)
  }
}
