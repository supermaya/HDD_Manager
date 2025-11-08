import { useState } from 'react'
import { Folder, Percent, HardDrive, Search } from 'lucide-react'
import { findSimilarFolders } from '../services/api'
import type { SimilarFolder } from '../types'

function Similarity() {
  const [threshold, setThreshold] = useState(90)
  const [minFiles, setMinFiles] = useState(5)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [results, setResults] = useState<SimilarFolder[]>([])

  const handleAnalyze = async () => {
    setIsAnalyzing(true)

    try {
      const data = await findSimilarFolders(threshold / 100, minFiles)
      setResults(data)
    } catch (error) {
      console.error('분석 오류:', error)
      alert('분석 중 오류가 발생했습니다.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">유사 폴더 탐지</h1>
        <p className="text-gray-400">파일명 유사도를 기반으로 중복/유사 폴더를 찾습니다</p>
      </div>

      {/* 분석 설정 */}
      <div className="max-w-3xl mb-8">
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
          <h2 className="text-xl font-bold mb-4">분석 설정</h2>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              유사도 임계값: {threshold}%
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="70"
                max="100"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="flex-1"
                disabled={isAnalyzing}
              />
              <span className="text-2xl font-bold text-blue-500 w-16 text-right">
                {threshold}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {threshold}% 이상 유사한 폴더를 찾습니다
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              최소 파일 개수: {minFiles}개
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="1"
                max="50"
                value={minFiles}
                onChange={(e) => setMinFiles(Number(e.target.value))}
                className="flex-1"
                disabled={isAnalyzing}
              />
              <span className="text-2xl font-bold text-blue-500 w-16 text-right">
                {minFiles}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              최소 {minFiles}개 이상의 파일이 있는 폴더만 비교합니다
            </p>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Search className="w-5 h-5" />
            {isAnalyzing ? '분석 중...' : '분석 시작'}
          </button>
        </div>
      </div>

      {/* 분석 결과 */}
      {results.length > 0 && (
        <div className="max-w-6xl">
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold">발견된 유사 폴더 ({results.length}쌍)</h2>
            </div>
            <div className="divide-y divide-gray-700">
              {results.map((result, index) => (
                <div key={index} className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Percent className="w-5 h-5 text-yellow-500" />
                    <span className="text-2xl font-bold text-yellow-500">
                      {(result.similarity_score * 100).toFixed(1)}%
                    </span>
                    <span className="text-gray-400">유사</span>
                    <span className="ml-auto text-sm text-gray-500">
                      공통 파일: {result.common_files}개 / 전체: {result.total_files}개
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* 폴더 1 */}
                    <div className="bg-gray-700 rounded-lg p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <Folder className="w-6 h-6 text-blue-500 flex-shrink-0 mt-1" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium mb-1 break-all">{result.folder1.name}</p>
                          <p className="text-xs text-gray-400 mb-1 break-all">{result.folder1.path}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <HardDrive className="w-3 h-3" />
                            {result.drive1_name}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div>
                          <span className="text-gray-400">파일:</span>{' '}
                          <strong>{result.folder1.file_count.toLocaleString()}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400">크기:</span>{' '}
                          <strong>{formatBytes(result.folder1.size)}</strong>
                        </div>
                      </div>
                    </div>

                    {/* 폴더 2 */}
                    <div className="bg-gray-700 rounded-lg p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <Folder className="w-6 h-6 text-green-500 flex-shrink-0 mt-1" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium mb-1 break-all">{result.folder2.name}</p>
                          <p className="text-xs text-gray-400 mb-1 break-all">{result.folder2.path}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <HardDrive className="w-3 h-3" />
                            {result.drive2_name}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div>
                          <span className="text-gray-400">파일:</span>{' '}
                          <strong>{result.folder2.file_count.toLocaleString()}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400">크기:</span>{' '}
                          <strong>{formatBytes(result.folder2.size)}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 안내 메시지 */}
      {!isAnalyzing && results.length === 0 && (
        <div className="max-w-3xl">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
            <Folder className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 mb-2">분석을 시작하여 유사 폴더를 찾으세요.</p>
            <p className="text-sm text-gray-500">
              파일명과 폴더 구조를 비교하여 중복된 백업이나 유사한 폴더를 찾아드립니다.
            </p>
          </div>
        </div>
      )}

      {isAnalyzing && (
        <div className="max-w-3xl">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-400">폴더 유사도를 분석하는 중...</p>
            <p className="text-sm text-gray-500 mt-2">잠시만 기다려주세요.</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default Similarity
