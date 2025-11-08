import { useState } from 'react'
import { Search, Filter, HardDrive, Folder, File } from 'lucide-react'
import { searchFiles, searchFolders } from '../services/api'
import type { FileSearchResult, FolderSearchResult } from '../types'

type SearchResult = {
  id: number
  name: string
  type: 'folder' | 'file'
  path: string
  driveName: string
  size: number
  modifiedDate?: string
}

function SearchPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [filterType, setFilterType] = useState<'all' | 'folder' | 'file'>('all')

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      alert('검색어를 입력해주세요.')
      return
    }

    setIsSearching(true)

    try {
      const results: SearchResult[] = []

      if (filterType === 'all' || filterType === 'file') {
        const fileResults = await searchFiles(searchQuery)
        fileResults.forEach((result: FileSearchResult, index) => {
          results.push({
            id: result.file.id || index,
            name: result.file.name,
            type: 'file',
            path: result.folder_path,
            driveName: result.drive_name,
            size: result.file.size,
            modifiedDate: result.file.modified_date,
          })
        })
      }

      if (filterType === 'all' || filterType === 'folder') {
        const folderResults = await searchFolders(searchQuery)
        folderResults.forEach((result: FolderSearchResult, index) => {
          results.push({
            id: result.folder.id || index + 10000,
            name: result.folder.name,
            type: 'folder',
            path: result.folder.path,
            driveName: result.drive_name,
            size: result.folder.size,
          })
        })
      }

      setSearchResults(results)
    } catch (error) {
      console.error('검색 오류:', error)
      alert('검색 중 오류가 발생했습니다.')
    } finally {
      setIsSearching(false)
    }
  }

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const filteredResults = searchResults.filter((result) => {
    if (filterType === 'all') return true
    return result.type === filterType
  })

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">전체 검색</h1>
        <p className="text-gray-400">모든 드라이브에서 파일과 폴더를 검색합니다</p>
      </div>

      {/* 검색 입력 */}
      <div className="max-w-4xl mb-8">
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="파일명 또는 폴더명을 입력하세요..."
                className="w-full pl-12 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isSearching}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSearching ? '검색 중...' : '검색'}
            </button>
          </div>

          {/* 필터 */}
          <div className="flex items-center gap-4">
            <Filter className="w-4 h-4 text-gray-400" />
            <div className="flex gap-2">
              <button
                onClick={() => setFilterType('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                전체
              </button>
              <button
                onClick={() => setFilterType('folder')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'folder'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                폴더만
              </button>
              <button
                onClick={() => setFilterType('file')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'file'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                파일만
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 검색 결과 */}
      <div className="max-w-4xl">
        {filteredResults.length > 0 && (
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold">
                검색 결과 ({filteredResults.length}개)
              </h2>
            </div>
            <div className="divide-y divide-gray-700">
              {filteredResults.map((result) => (
                <div
                  key={result.id}
                  className="p-6 hover:bg-gray-750 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      {result.type === 'folder' ? (
                        <Folder className="w-8 h-8 text-blue-500" />
                      ) : (
                        <File className="w-8 h-8 text-purple-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg mb-1">{result.name}</h3>
                      <p className="text-sm text-gray-400 mb-2 truncate">{result.path}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <HardDrive className="w-3 h-3" />
                          {result.driveName}
                        </div>
                        <span>{formatBytes(result.size)}</span>
                        {result.modifiedDate && (
                          <span>수정일: {new Date(result.modifiedDate).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {searchQuery && !isSearching && filteredResults.length === 0 && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
            <Search className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">검색 결과가 없습니다.</p>
            <p className="text-sm text-gray-500 mt-2">다른 검색어를 시도해보세요.</p>
          </div>
        )}

        {!searchQuery && !isSearching && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
            <Search className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">검색어를 입력하고 검색 버튼을 클릭하세요.</p>
            <p className="text-sm text-gray-500 mt-2">
              모든 스캔된 드라이브에서 파일과 폴더를 검색할 수 있습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SearchPage
