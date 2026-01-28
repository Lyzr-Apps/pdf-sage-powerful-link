'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  Search,
  Upload,
  FileText,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  BookOpen,
  Send,
  X,
  File
} from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import type { NormalizedAgentResponse } from '@/lib/aiAgent'

// Agent and RAG configuration from workflow
const AGENT_ID = '697a2d0a63fc9059d8aa1e83'
const RAG_ID = '697a2cf7115a3970d1743710'

// TypeScript interfaces from actual_test_response
interface Source {
  document_name?: string
  page?: number
  excerpt?: string
  chunk_id?: string
  score?: number
}

interface SearchResult {
  answer: string
  sources: Source[]
  confidence: number
  related_topics: string[]
  follow_up_suggestions: string[]
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  result?: SearchResult
  timestamp: Date
}

// Subcomponents defined outside Home() to prevent re-creation
function WelcomeState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div className="bg-indigo-600/10 p-6 rounded-full mb-6">
        <Sparkles className="w-16 h-16 text-indigo-500" />
      </div>
      <h2 className="text-3xl font-bold text-white mb-4">
        Welcome to Knowledge Search
      </h2>
      <p className="text-gray-400 text-lg mb-8 max-w-md">
        Upload documents and start asking questions to get AI-powered answers with citations
      </p>
      <div className="bg-[#252538] rounded-lg p-6 max-w-lg">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-500" />
          Quick Start Tips
        </h3>
        <ul className="text-gray-300 text-sm space-y-2 text-left">
          <li className="flex items-start gap-2">
            <span className="text-indigo-500 mt-1">1.</span>
            <span>Click "Upload Documents" to add PDF files to your knowledge base</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-500 mt-1">2.</span>
            <span>Type your question in the search box below</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-500 mt-1">3.</span>
            <span>Get AI-generated answers with source citations</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-500 mt-1">4.</span>
            <span>Click follow-up suggestions to explore related topics</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

function DocumentSidebar({ isOpen, onToggle, onUploadComplete }: {
  isOpen: boolean
  onToggle: () => void
  onUploadComplete: () => void
}) {
  const [showUpload, setShowUpload] = useState(false)

  const handleUploadSuccess = () => {
    onUploadComplete()
  }

  return (
    <div className={`${isOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-[#1a1a2e] border-r border-gray-800 flex flex-col overflow-hidden`}>
      {isOpen && (
        <>
          <div className="p-4 border-b border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-500" />
                Documents
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggle}
                className="text-gray-400 hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            </div>
            <Button
              onClick={() => setShowUpload(true)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Documents
            </Button>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="text-gray-400 text-sm text-center py-8">
              <File className="w-12 h-12 mx-auto mb-3 text-gray-600" />
              <p>Upload PDFs to see them here</p>
            </div>
          </ScrollArea>

          {showUpload && (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
              <div className="bg-[#1a1a2e] rounded-lg max-w-2xl w-full max-h-[80vh] overflow-auto">
                <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">Upload Documents</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowUpload(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
                <div className="p-6">
                  <KnowledgeBaseUpload
                    ragId={RAG_ID}
                    onUploadSuccess={handleUploadSuccess}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-[70%]">
          <p className="text-sm">{message.content}</p>
        </div>
      </div>
    )
  }

  // Assistant message with result data
  const result = message.result

  return (
    <div className="flex justify-start mb-6">
      <div className="bg-[#252538] text-white rounded-2xl rounded-tl-sm px-5 py-4 max-w-[80%]">
        {/* Answer text with inline citation markers */}
        <div className="text-sm leading-relaxed mb-4 whitespace-pre-wrap">
          {result?.answer || message.content}
        </div>

        {/* Confidence badge */}
        {result && typeof result.confidence === 'number' && (
          <div className="mb-3">
            <Badge
              variant="outline"
              className={`${
                result.confidence > 0.7
                  ? 'border-green-500/50 text-green-400'
                  : result.confidence > 0.4
                  ? 'border-yellow-500/50 text-yellow-400'
                  : 'border-gray-500/50 text-gray-400'
              }`}
            >
              Confidence: {(result.confidence * 100).toFixed(0)}%
            </Badge>
          </div>
        )}

        {/* Sources accordion */}
        {result && result.sources && result.sources.length > 0 && (
          <Accordion type="single" collapsible className="mb-4">
            <AccordionItem value="sources" className="border-gray-700">
              <AccordionTrigger className="text-sm text-indigo-400 hover:text-indigo-300">
                View Sources ({result.sources.length})
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pt-2">
                  {result.sources.map((source, idx) => (
                    <div
                      key={idx}
                      className="bg-[#1a1a2e] rounded-lg p-3 border border-gray-700"
                    >
                      <div className="flex items-start gap-3">
                        <Badge className="bg-indigo-600/20 text-indigo-400 border-indigo-600/30">
                          [{idx + 1}]
                        </Badge>
                        <div className="flex-1 text-xs">
                          {source.document_name && (
                            <div className="font-semibold text-white mb-1">
                              {source.document_name}
                            </div>
                          )}
                          {source.page && (
                            <div className="text-gray-400 mb-2">
                              Page {source.page}
                            </div>
                          )}
                          {source.excerpt && (
                            <div className="text-gray-300 italic leading-relaxed">
                              "{source.excerpt}"
                            </div>
                          )}
                          {source.score && (
                            <div className="text-gray-500 mt-2">
                              Relevance: {(source.score * 100).toFixed(0)}%
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}

        {/* Related topics */}
        {result && result.related_topics && result.related_topics.length > 0 && (
          <div className="mb-3">
            <div className="text-xs text-gray-400 mb-2">Related Topics:</div>
            <div className="flex flex-wrap gap-2">
              {result.related_topics.map((topic, idx) => (
                <Badge
                  key={idx}
                  variant="outline"
                  className="border-gray-600 text-gray-300 text-xs"
                >
                  {topic}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up suggestions as clickable chips */}
        {result && result.follow_up_suggestions && result.follow_up_suggestions.length > 0 && (
          <div>
            <div className="text-xs text-gray-400 mb-2">Suggested Questions:</div>
            <div className="flex flex-wrap gap-2">
              {result.follow_up_suggestions.map((suggestion, idx) => (
                <Badge
                  key={idx}
                  className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-600/30 cursor-pointer text-xs"
                >
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [sessionId] = useState(() => `session_${Date.now()}`)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSubmit = async (question?: string) => {
    const messageText = question || input
    if (!messageText.trim() || loading) return

    // Add user message
    const userMessage: Message = {
      id: `msg_${Date.now()}_user`,
      role: 'user',
      content: messageText,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      // Call agent with session ID for conversation continuity
      const result = await callAIAgent(messageText, AGENT_ID, {
        session_id: sessionId,
        user_id: 'user_default'
      })

      // Extract result data from normalized response
      let searchResult: SearchResult | undefined

      if (result.success && result.response.status === 'success') {
        const resultData = result.response.result

        // Map response fields to SearchResult interface
        searchResult = {
          answer: resultData.answer || 'No answer provided',
          sources: resultData.sources || [],
          confidence: resultData.confidence ?? 0,
          related_topics: resultData.related_topics || [],
          follow_up_suggestions: resultData.follow_up_suggestions || []
        }
      }

      // Add assistant message
      const assistantMessage: Message = {
        id: `msg_${Date.now()}_assistant`,
        role: 'assistant',
        content: searchResult?.answer || 'Sorry, I encountered an error processing your request.',
        result: searchResult,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])

    } catch (error) {
      // Add error message
      const errorMessage: Message = {
        id: `msg_${Date.now()}_error`,
        role: 'assistant',
        content: 'Sorry, there was an error processing your request. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    handleSubmit(suggestion)
  }

  return (
    <div className="h-screen bg-[#1a1a2e] flex overflow-hidden">
      {/* Document Sidebar */}
      <DocumentSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onUploadComplete={() => {
          // Could refresh document list here
        }}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-[#252538] border-b border-gray-800 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="text-gray-400 hover:text-white"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            )}
            <div className="bg-indigo-600/10 p-2 rounded-lg">
              <Sparkles className="w-6 h-6 text-indigo-500" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">Knowledge Search Assistant</h1>
              <p className="text-gray-400 text-xs">AI-powered document search with citations</p>
            </div>
          </div>
          <Badge className="bg-green-600/20 text-green-400 border-green-600/30">
            Active
          </Badge>
        </div>

        {/* Messages Container */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6"
        >
          {messages.length === 0 ? (
            <WelcomeState />
          ) : (
            <div className="max-w-4xl mx-auto">
              {messages.map(message => (
                <div
                  key={message.id}
                  onClick={() => {
                    // Handle follow-up suggestion clicks
                    if (message.role === 'assistant' && message.result?.follow_up_suggestions) {
                      const target = (window.event?.target as HTMLElement)
                      if (target?.tagName === 'SPAN' && target.classList.contains('cursor-pointer')) {
                        const suggestion = target.textContent || ''
                        handleSuggestionClick(suggestion)
                      }
                    }
                  }}
                >
                  <MessageBubble message={message} />
                </div>
              ))}

              {/* Loading indicator */}
              {loading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-[#252538] text-white rounded-2xl rounded-tl-sm px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                      <span className="text-sm text-gray-300">Searching documents...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search Input - Fixed at bottom */}
        <div className="bg-[#252538] border-t border-gray-800 p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask anything about your documents..."
                  disabled={loading}
                  className="h-12 bg-[#1a1a2e] border-gray-700 text-white placeholder:text-gray-500 pr-12 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              </div>
              <Button
                onClick={() => handleSubmit()}
                disabled={!input.trim() || loading}
                className="h-12 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Press Enter to send • Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
