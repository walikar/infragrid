import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Layout from '@/components/Layout'
import api from '@/utils/api'
import { FiPlus, FiEye, FiClock } from 'react-icons/fi'
import { formatDistanceToNow } from 'date-fns'

export default function ClinicianDashboard() {
  const router = useRouter()
  const [cases, setCases] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCases()
  }, [])

  const fetchCases = async () => {
    try {
      const response = await api.get('/api/cases')
      setCases(response.data)
    } catch (error) {
      console.error('Failed to fetch cases:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    const colors: any = {
      draft: 'bg-gray-100 text-gray-700',
      analyzing: 'bg-blue-100 text-blue-700',
      pending_review: 'bg-yellow-100 text-yellow-700',
      reviewed: 'bg-green-100 text-green-700',
      finalized: 'bg-purple-100 text-purple-700',
    }
    return colors[status] || 'bg-gray-100 text-gray-700'
  }

  return (
    <Layout>
      <Head>
        <title>My Cases - Alphagrid</title>
      </Head>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Cases</h1>
            <p className="text-gray-600 mt-1">Manage and analyze patient cases</p>
          </div>
          <button
            onClick={() => router.push('/clinician/new-case')}
            className="flex items-center space-x-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors"
          >
            <FiPlus className="w-5 h-5" />
            <span>New Case</span>
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading cases...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
            <p className="text-gray-600">No cases yet. Create your first case to get started.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cases.map((caseItem) => (
              <div
                key={caseItem._id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/clinician/cases/${caseItem._id}`)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{caseItem.caseId}</h3>
                    <p className="text-sm text-gray-600">{caseItem.patientName}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(caseItem.status)}`}>
                    {caseItem.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <FiClock className="w-4 h-4" />
                    <span>{formatDistanceToNow(new Date(caseItem.createdAt), { addSuffix: true })}</span>
                  </div>
                  <p><strong>Diagnosis:</strong> {caseItem.diagnosis}</p>
                  {caseItem.topPrediction && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-500">AI Prediction</p>
                      <p className="font-medium text-gray-900">{caseItem.topPrediction.condition}</p>
                      <p className="text-xs text-gray-600">
                        Confidence: {(caseItem.topPrediction.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    router.push(`/clinician/cases/${caseItem._id}`)
                  }}
                  className="mt-4 w-full flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <FiEye className="w-4 h-4" />
                  <span>View Details</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}

