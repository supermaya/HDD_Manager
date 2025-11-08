import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import { HardDrive, Search, Tags, Database, Settings } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Scanner from './pages/Scanner'
import SearchPage from './pages/SearchPage'
import Similarity from './pages/Similarity'
import TagManager from './pages/TagManager'

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')

  return (
    <Router>
      <div className="flex h-screen bg-gray-900 text-gray-100">
        {/* Sidebar */}
        <aside className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-700">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <HardDrive className="w-6 h-6" />
              HDD Manager
            </h1>
            <p className="text-xs text-gray-400 mt-1">메타데이터 관리 시스템</p>
          </div>

          <nav className="flex-1 p-4">
            <ul className="space-y-2">
              <li>
                <Link
                  to="/"
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'dashboard'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Database className="w-5 h-5" />
                  대시보드
                </Link>
              </li>
              <li>
                <Link
                  to="/scanner"
                  onClick={() => setActiveTab('scanner')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'scanner'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <HardDrive className="w-5 h-5" />
                  디스크 스캔
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  onClick={() => setActiveTab('search')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'search'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Search className="w-5 h-5" />
                  전체 검색
                </Link>
              </li>
              <li>
                <Link
                  to="/similarity"
                  onClick={() => setActiveTab('similarity')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'similarity'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Settings className="w-5 h-5" />
                  유사 폴더 탐지
                </Link>
              </li>
              <li>
                <Link
                  to="/tags"
                  onClick={() => setActiveTab('tags')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'tags'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Tags className="w-5 h-5" />
                  태그 관리
                </Link>
              </li>
            </ul>
          </nav>

          <div className="p-4 border-t border-gray-700 text-xs text-gray-500">
            <p>v0.1.0</p>
            <p>로컬 데이터베이스 연결됨</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/similarity" element={<Similarity />} />
            <Route path="/tags" element={<TagManager />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
