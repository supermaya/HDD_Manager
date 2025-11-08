import { useState, useEffect } from 'react'
import { HardDrive, Folder, File, Calendar, Trash2 } from 'lucide-react'
import { getDrives, deleteDrive } from '../services/api'
import type { Drive } from '../types'

function Dashboard() {
  const [drives, setDrives] = useState<Drive[]>([])
  const [loading, setLoading] = useState(true)

  const loadDrives = async () => {
    try {
      setLoading(true)
      const data = await getDrives()
      setDrives(data)
    } catch (error) {
      console.error('Failed to load drives:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteDrive = async (driveId: number, driveName: string) => {
    if (!confirm(`"${driveName}" 드라이브를 삭제하시겠습니까?`)) {
      return
    }

    try {
      await deleteDrive(driveId)
      await loadDrives()
    } catch (error) {
      console.error('Failed to delete drive:', error)
      alert('드라이브 삭제 중 오류가 발생했습니다.')
    }
  }

  useEffect(() => {
    loadDrives()
  }, [])

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">대시보드</h1>
        <p className="text-gray-400">등록된 하드디스크 현황</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">총 드라이브</p>
              <p className="text-3xl font-bold mt-2">{drives.length}</p>
            </div>
            <HardDrive className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">총 폴더</p>
              <p className="text-3xl font-bold mt-2">
                {drives.reduce((sum, d) => sum + d.folder_count, 0).toLocaleString()}
              </p>
            </div>
            <Folder className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">총 파일</p>
              <p className="text-3xl font-bold mt-2">
                {drives.reduce((sum, d) => sum + d.file_count, 0).toLocaleString()}
              </p>
            </div>
            <File className="w-12 h-12 text-purple-500" />
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">총 사용량</p>
              <p className="text-3xl font-bold mt-2">
                {formatBytes(drives.reduce((sum, d) => sum + d.used_capacity, 0))}
              </p>
            </div>
            <Calendar className="w-12 h-12 text-orange-500" />
          </div>
        </div>
      </div>

      {/* 드라이브 목록 */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold">드라이브 목록</h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12 text-gray-400">
                <p>로딩 중...</p>
              </div>
            ) : (
              drives.map((drive) => (
                <div
                  key={drive.id}
                  className="bg-gray-700 p-6 rounded-lg border border-gray-600 hover:border-blue-500 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <HardDrive className="w-8 h-8 text-blue-500" />
                      <div>
                        <h3 className="text-lg font-bold">{drive.name}</h3>
                        <p className="text-sm text-gray-400">{drive.path}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm text-gray-400">마지막 스캔</p>
                        <p className="text-sm">{new Date(drive.scan_date).toLocaleString()}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteDrive(drive.id!, drive.name)}
                        className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                        title="드라이브 삭제"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* 용량 바 */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span>{formatBytes(drive.used_capacity)} 사용</span>
                      <span>{formatBytes(drive.total_capacity)} 전체</span>
                    </div>
                    <div className="w-full bg-gray-600 rounded-full h-3">
                      <div
                        className="bg-blue-500 h-3 rounded-full transition-all"
                        style={{
                          width: `${Math.min((drive.used_capacity / drive.total_capacity) * 100, 100)}%`,
                        }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {Math.round((drive.used_capacity / drive.total_capacity) * 100)}% 사용 중
                    </div>
                  </div>

                  {/* 통계 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Folder className="w-4 h-4 text-green-500" />
                      <span className="text-sm">
                        폴더: <strong>{drive.folder_count.toLocaleString()}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <File className="w-4 h-4 text-purple-500" />
                      <span className="text-sm">
                        파일: <strong>{drive.file_count.toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {drives.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <HardDrive className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>등록된 드라이브가 없습니다.</p>
              <p className="text-sm mt-2">디스크 스캔 메뉴에서 새 드라이브를 추가하세요.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
