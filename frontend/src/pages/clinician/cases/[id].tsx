import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Layout from '@/components/Layout'
import api from '@/utils/api'
import { FiActivity, FiMessageSquare, FiSend } from 'react-icons/fi'
import { format } from 'date-fns'

export default function CaseDetailPage() {
  const router = useRouter()
  const { id } = router.query
  const [caseData, setCaseData] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) {
      fetchCase()
      fetchComments()
    }
  }, [id])

  const fetchCase = async () => {
    try {
      const response = await api.get(`/api/cases/${id}`)
      setCaseData(response.data)
    } catch (error) {
      console.error('Failed to fetch case:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    try {
      const response = await api.get(`/api/comments/case/${id}`)
      setComments(response.data)
    } catch (error) {
      console.error('Failed to fetch comments:', error)
    }
  }

  const handleAnalyze = async () => {
    setAnalyzing(true)
    try {
      const response = await api.post(`/api/cases/${id}/analyze`)
      setCaseData(response.data)
      alert('Analysis completed successfully!')
    } catch (error: any) {
      alert(error.response?.data?.error || 'Analysis failed')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim()) return

    try {
      const response = await api.post('/api/comments', {
        caseId: id,
        content: newComment,
        type: 'note'
      })
      setComments([response.data, ...comments])
      setNewComment('')
    } catch (error) {
      alert('Failed to add comment')
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        </div>
      </Layout>
    )
  }

  if (!caseData) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-600">Case not found</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <Head>
        <title>{caseData.caseId} - Alphagrid</title>
      </Head>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-primary-600 hover:text-primary-700 mb-4"
          >
            ← Back to Cases
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{caseData.caseId}</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Patient Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">Patient Information</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Patient Name</p>
                  <p className="font-medium">{caseData.patientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Patient ID</p>
                  <p className="font-medium">{caseData.patientId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Age</p>
                  <p className="font-medium">{caseData.age}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Gender</p>
                  <p className="font-medium capitalize">{caseData.gender}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-sm text-gray-600">Diagnosis</p>
                  <p className="font-medium">{caseData.diagnosis}</p>
                </div>
                {caseData.notes && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-600">Notes</p>
                    <p className="font-medium">{caseData.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* X-Ray Image */}
            {caseData.imageUrl && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">X-Ray Image</h2>
                  {caseData.status === 'draft' && (
                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                    >
                      <FiActivity className="w-4 h-4" />
                      <span>{analyzing ? 'Analyzing...' : 'Run AI Analysis'}</span>
                    </button>
                  )}
                </div>
                <img
                  src={caseData.imageUrl}
                  alt="X-Ray"
                  className="w-full rounded-lg"
                />
              </div>
            )}

            {/* AI Results */}
            {caseData.heatmapUrl && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">AI Analysis Results</h2>
                
                <div className="mb-6">
                  <h3 className="font-medium mb-2">Heatmap Visualization</h3>
                  <img
                    src={caseData.heatmapUrl}
                    alt="Heatmap"
                    className="w-full rounded-lg"
                  />
                </div>

                {caseData.topPrediction && (
                  <div className="bg-primary-50 p-4 rounded-lg mb-4">
                    <p className="text-sm text-gray-600 mb-1">Top Prediction</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {caseData.topPrediction.condition}
                    </p>
                    <p className="text-sm text-gray-600">
                      Confidence: {(caseData.topPrediction.confidence * 100).toFixed(2)}%
                    </p>
                  </div>
                )}

                {caseData.aiPredictions && (
                  <div>
                    <h3 className="font-medium mb-3">All Predictions</h3>
                    <div className="space-y-2">
                      {Object.entries(caseData.aiPredictions)
                        .sort(([, a]: any, [, b]: any) => b - a)
                        .slice(0, 5)
                        .map(([condition, confidence]: any) => (
                          <div key={condition} className="flex justify-between items-center">
                            <span className="text-sm text-gray-700">{condition}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-32 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-primary-600 h-2 rounded-full"
                                  style={{ width: `${confidence * 100}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-600 w-12">
                                {(confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold mb-3">Case Status</h3>
              <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium capitalize">
                {caseData.status.replace('_', ' ')}
              </span>
              <div className="mt-4 text-sm text-gray-600">
                <p>Created: {format(new Date(caseData.createdAt), 'PPp')}</p>
                {caseData.analyzedAt && (
                  <p>Analyzed: {format(new Date(caseData.analyzedAt), 'PPp')}</p>
                )}
              </div>
            </div>

            {/* Comments */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold mb-4 flex items-center space-x-2">
                <FiMessageSquare className="w-5 h-5" />
                <span>Comments</span>
              </h3>

              <div className="mb-4">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Add a comment..."
                />
                <button
                  onClick={handleAddComment}
                  className="mt-2 flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
                >
                  <FiSend className="w-4 h-4" />
                  <span>Post Comment</span>
                </button>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {comments.map((comment) => (
                  <div key={comment._id} className="border-l-2 border-primary-600 pl-3">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-sm font-medium text-gray-900">
                        {comment.userId?.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(comment.createdAt), 'PPp')}
                      </p>
                    </div>
                    <p className="text-sm text-gray-700">{comment.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

