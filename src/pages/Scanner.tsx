import { useState } from 'react'
import { HardDrive, FolderOpen, Play, StopCircle, CheckCircle } from 'lucide-react'
import { selectFolder, scanDrive } from '../services/api'
import { useNavigate } from 'react-router-dom'

function Scanner() {
  const [selectedPath, setSelectedPath] = useState('')
  const [driveName, setDriveName] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState('')
  const navigate = useNavigate()

  const handleSelectFolder = async () => {
    try {
      const selected = await selectFolder()
      if (selected) {
        setSelectedPath(selected)
      }
    } catch (error) {
      console.error('폴더 선택 오류:', error)
      const errorMessage = error instanceof Error ? error.message : String(error)
      alert(`폴더 선택 중 오류가 발생했습니다:\n\n${errorMessage}`)
    }
  }

  const handleStartScan = async () => {
    if (!selectedPath || !driveName) {
      alert('드라이브 이름과 경로를 입력해주세요.')
      return
    }

    setIsScanning(true)
    setScanResult('')

    try {
      const result = await scanDrive(selectedPath, driveName)
      setScanResult(result)
      alert(`스캔 완료!\n\n${result}`)

      // 스캔 완료 후 대시보드로 이동
      setTimeout(() => {
        navigate('/')
      }, 2000)
    } catch (error) {
      console.error('스캔 오류:', error)
      alert(`스캔 중 오류가 발생했습니다:\n${error}`)
    } finally {
      setIsScanning(false)
    }
  }

  const handleStopScan = () => {
    // TODO: 스캔 중지 로직
    setIsScanning(false)
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">디스크 스캔</h1>
        <p className="text-gray-400">하드디스크의 메타데이터를 스캔하여 저장합니다</p>
      </div>

      <div className="max-w-3xl">
        {/* 스캔 설정 */}
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">스캔 설정</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">드라이브 이름</label>
              <input
                type="text"
                value={driveName}
                onChange={(e) => setDriveName(e.target.value)}
                placeholder="예: 외장하드 1, NAS 백업 등"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
                disabled={isScanning}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">스캔 경로</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={selectedPath}
                  onChange={(e) => setSelectedPath(e.target.value)}
                  placeholder="스캔할 폴더를 선택하세요"
                  className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
                  disabled={isScanning}
                />
                <button
                  onClick={handleSelectFolder}
                  disabled={isScanning}
                  className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <FolderOpen className="w-4 h-4" />
                  선택
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            {!isScanning ? (
              <button
                onClick={handleStartScan}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <Play className="w-5 h-5" />
                스캔 시작
              </button>
            ) : (
              <button
                onClick={handleStopScan}
                className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <StopCircle className="w-5 h-5" />
                스캔 중지
              </button>
            )}
          </div>
        </div>

        {/* 스캔 진행 상황 */}
        {isScanning && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-center justify-center gap-4 py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <div>
                <h2 className="text-xl font-bold mb-1">스캔 진행 중...</h2>
                <p className="text-sm text-gray-400">파일 시스템을 분석하고 있습니다.</p>
              </div>
            </div>
          </div>
        )}

        {/* 스캔 결과 */}
        {scanResult && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-center gap-3 text-green-500 mb-3">
              <CheckCircle className="w-6 h-6" />
              <h2 className="text-xl font-bold">스캔 완료</h2>
            </div>
            <p className="text-gray-300">{scanResult}</p>
            <p className="text-sm text-gray-400 mt-2">대시보드로 이동 중...</p>
          </div>
        )}

        {/* 안내 메시지 */}
        {!isScanning && !scanResult && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-start gap-4">
              <HardDrive className="w-12 h-12 text-blue-500 flex-shrink-0" />
              <div>
                <h3 className="font-bold mb-2">스캔 안내</h3>
                <ul className="text-sm text-gray-400 space-y-1">
                  <li>• 스캔은 실제 파일을 수정하지 않으며, 메타데이터만 수집합니다.</li>
                  <li>• 대용량 드라이브의 경우 스캔에 시간이 소요될 수 있습니다.</li>
                  <li>• 스캔 중에도 다른 작업을 수행할 수 있습니다.</li>
                  <li>• 네트워크 드라이브(NAS)도 스캔 가능합니다.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Scanner
