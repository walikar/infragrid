import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Layout from '@/components/Layout'
import api from '@/utils/api'
import { FiMessageSquare, FiSend, FiCheckCircle } from 'react-icons/fi'
import { format } from 'date-fns'

export default function ReviewerCaseDetailPage() {
  const router = useRouter()
  const { id } = router.query
  const [caseData, setCaseData] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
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

  const handleAddComment = async (type = 'review') => {
    if (!newComment.trim()) return

    try {
      const response = await api.post('/api/comments', {
        caseId: id,
        content: newComment,
        type
      })
      setComments([response.data, ...comments])
      setNewComment('')
    } catch (error) {
      alert('Failed to add comment')
    }
  }

  const handleUpdateStatus = async (status: string) => {
    try {
      await api.patch(`/api/cases/${id}`, { status })
      fetchCase()
      alert(`Case ${status} successfully!`)
    } catch (error) {
      alert('Failed to update case status')
    }
  }

  if (loading || !caseData) {
    return (
      <Layout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <Head>
        <title>{caseData.caseId} - Review - Alphagrid</title>
      </Head>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => router.back()} className="text-primary-600 hover:text-primary-700 mb-4">
          ← Back to Cases
        </button>

        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{caseData.caseId}</h1>
            <p className="text-gray-600">Review case analysis and provide feedback</p>
          </div>
          <div className="space-x-2">
            {caseData.status === 'pending_review' && (
              <>
                <button
                  onClick={() => handleUpdateStatus('reviewed')}
                  className="inline-flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  <FiCheckCircle className="w-4 h-4" />
                  <span>Approve</span>
                </button>
                <button
                  onClick={() => handleUpdateStatus('finalized')}
                  className="inline-flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                >
                  <FiCheckCircle className="w-4 h-4" />
                  <span>Finalize</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* AI Analysis */}
            {caseData.heatmapUrl && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">AI Analysis</h2>
                
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Original X-Ray</p>
                    <img src={caseData.imageUrl} alt="X-Ray" className="w-full rounded-lg" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-2">AI Heatmap</p>
                    <img src={caseData.heatmapUrl} alt="Heatmap" className="w-full rounded-lg" />
                  </div>
                </div>

                {caseData.topPrediction && (
                  <div className="bg-primary-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Top AI Prediction</p>
                    <p className="text-xl font-semibold text-gray-900">
                      {caseData.topPrediction.condition}
                    </p>
                    <p className="text-sm text-gray-600">
                      Confidence: {(caseData.topPrediction.confidence * 100).toFixed(2)}%
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Patient Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">Patient Information</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Patient Name</p>
                  <p className="font-medium">{caseData.patientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Age / Gender</p>
                  <p className="font-medium">{caseData.age} / {caseData.gender}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-sm text-gray-600">Diagnosis</p>
                  <p className="font-medium">{caseData.diagnosis}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Review Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold mb-4 flex items-center space-x-2">
                <FiMessageSquare className="w-5 h-5" />
                <span>Review Comments</span>
              </h3>

              <div className="mb-4">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Add your review comments..."
                />
                <button
                  onClick={() => handleAddComment('review')}
                  className="mt-2 w-full flex items-center justify-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
                >
                  <FiSend className="w-4 h-4" />
                  <span>Post Review</span>
                </button>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {comments.map((comment) => (
                  <div
                    key={comment._id}
                    className={`border-l-2 pl-3 ${
                      comment.type === 'review' ? 'border-purple-600' : 'border-primary-600'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {comment.userId?.name || 'Unknown'}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">{comment.type}</p>
                      </div>
                      <p className="text-xs text-gray-500">
                        {format(new Date(comment.createdAt), 'PPp')}
                      </p>
                    </div>
                    <p className="text-sm text-gray-700">{comment.content}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold mb-3">Case Timeline</h3>
              <div className="space-y-2 text-sm">
                <p className="text-gray-600">
                  Created: {format(new Date(caseData.createdAt), 'PPp')}
                </p>
                {caseData.analyzedAt && (
                  <p className="text-gray-600">
                    Analyzed: {format(new Date(caseData.analyzedAt), 'PPp')}
                  </p>
                )}
                {caseData.reviewedAt && (
                  <p className="text-gray-600">
                    Reviewed: {format(new Date(caseData.reviewedAt), 'PPp')}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

