// Drive types
export interface Drive {
  id?: number
  name: string
  path: string
  total_capacity: number
  used_capacity: number
  scan_date: string
  folder_count: number
  file_count: number
}

// Folder types
export interface Folder {
  id?: number
  drive_id: number
  path: string
  parent_id?: number
  name: string
  size: number
  file_count: number
  tags?: string
}

// File types
export interface FileItem {
  id?: number
  folder_id: number
  name: string
  extension?: string
  size: number
  modified_date: string
}

// Tag types
export interface Tag {
  id?: number
  name: string
  color: string
  auto_generated: boolean
}

// Search result types
export interface FileSearchResult {
  file: FileItem
  folder_path: string
  drive_name: string
}

export interface FolderSearchResult {
  folder: Folder
  drive_name: string
}

// Similarity types
export interface SimilarFolder {
  folder1: Folder
  folder2: Folder
  similarity_score: number
  common_files: number
  total_files: number
  drive1_name: string
  drive2_name: string
}

// GPT types
export interface TagSuggestion {
  tags: string[]
  category: string
  description: string
}
