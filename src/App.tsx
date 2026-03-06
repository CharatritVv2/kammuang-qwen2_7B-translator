import { useState, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { Languages, Send, Loader2, Copy, Check, XCircle, Clock } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const API_URL = 'https://charatrit-kammuang-translator-api.hf.space/translate'
const MAX_LENGTH = 500

function App() {
  const [text, setText] = useState('')
  const [inputError, setInputError] = useState('')
  
  const [copied1, setCopied1] = useState(false)
  const [copied2, setCopied2] = useState(false)
  
  const abortControllerRef = useRef<AbortController | null>(null)

  const translateMutation = useMutation({
    mutationFn: async ({ inputText }: { inputText: string }) => {
      abortControllerRef.current = new AbortController()
      const startTime = performance.now()
      
      try {
        const response = await axios.post(API_URL, 
          { text: inputText, mode: 'th2enkm' }, // ⚠️ บังคับส่งเป็นโหมดนี้โหมดเดียว
          { signal: abortControllerRef.current.signal }
        )
        const endTime = performance.now()
        
        return { 
          lang1: response.data.lang1, 
          lang2: response.data.lang2, 
          time: ((endTime - startTime) / 1000).toFixed(2) 
        }
      } catch (error) {
        if (axios.isCancel(error)) throw new Error("CANCELLED")
        throw error
      }
    }
  })

  // ⚠️ ปรับระบบตรวจสอบให้ดักเฉพาะภาษาอังกฤษ (เพราะบังคับพิมพ์ไทย)
  const validateInput = (inputText: string) => {
    const hasThai = /[ก-๙]/.test(inputText)
    const hasEng = /[a-zA-Z]/.test(inputText)

    if (!hasThai && hasEng) return "รองรับภาษาไทยครับ! กรุณาพิมพ์ภาษาไทย"
    return ""
  }

  const handleTranslate = () => {
    if (!text.trim()) return
    const errorMsg = validateInput(text)
    if (errorMsg) {
      setInputError(errorMsg)
      return
    }
    setInputError('')
    translateMutation.mutate({ inputText: text })
  }

  const handleCancel = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort()
  }

  const copyText = (textToCopy: string, boxNum: 1 | 2) => {
    navigator.clipboard.writeText(textToCopy)
    if (boxNum === 1) { setCopied1(true); setTimeout(() => setCopied1(false), 2000) }
    else { setCopied2(true); setTimeout(() => setCopied2(false), 2000) }
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 flex items-center justify-center p-4 font-sans selection:bg-zinc-800">
      <div className="max-w-3xl w-full bg-[#18181b] border border-zinc-800/50 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-zinc-800/80">
          <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center border border-zinc-800 shadow-inner shrink-0">
            <Languages className="w-6 h-6 text-zinc-400" />
          </div>
          <div>
            <h1 className="text-xl font-medium text-zinc-100 tracking-wide">KamMuang AI Translator</h1>
            <p className="text-sm text-zinc-500">Thai ➔ English & KamMuang (Qwen2 7B)</p>
          </div>
        </div>

        {/* Input Area */}
        <div className="space-y-4">
          <div className="relative">
            <textarea
              className={`w-full bg-[#09090b] text-zinc-200 border ${
                inputError || text.length > MAX_LENGTH ? 'border-red-500/50' : 'border-zinc-800'
              } rounded-xl p-4 h-32 focus:outline-none focus:border-zinc-600 transition-all resize-none placeholder:text-zinc-600 text-lg shadow-inner`}
              placeholder="พิมพ์ข้อความภาษาไทยที่นี่..."
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (e.target.value.length > MAX_LENGTH) {
                  setInputError(`จำกัดสูงสุด ${MAX_LENGTH} ตัวอักษรครับ`);
                } else {
                  if (inputError.includes('จำกัดสูงสุด')) setInputError('');
                }
              }}
            />

            {/* ตัวนับตัวอักษรที่มุมขวาล่างภายในกล่อง */}
            <div className={`absolute bottom-2 right-4 text-[10px] font-mono px-2 py-1 rounded border ${
              text.length > MAX_LENGTH 
                ? 'bg-red-500/10 text-red-500 border-red-500/20' 
                : 'bg-zinc-900 text-zinc-500 border-zinc-800'
            }`}>
              {text.length} / {MAX_LENGTH}
            </div>

            <AnimatePresence>
              {inputError && (
                <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-red-400 text-sm mt-2 flex items-center gap-1">
                  <XCircle className="w-4 h-4" /> {inputError}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Action Buttons */}
          {translateMutation.isPending ? (
            <button
              onClick={handleCancel}
              className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-medium py-3.5 px-4 rounded-xl transition-all flex justify-center items-center gap-2"
            >
              <XCircle className="w-5 h-5" />
              ยกเลิกการประมวลผล (Cancel)
            </button>
          ) : (
            <button
              onClick={handleTranslate}
              disabled={!text.trim() || text.length > MAX_LENGTH || !!inputError}
              className="w-full bg-zinc-100 hover:bg-white text-zinc-900 font-medium py-3.5 px-4 rounded-xl transition-all flex justify-center items-center gap-2 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed shadow-lg"
            >
              <Send className="w-5 h-5" />
              Translate Now
            </button>
          )}

          {/* Output Area - แบ่ง 2 กล่อง */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* กล่องที่ 1 (English) */}
            <div className="bg-[#09090b] border border-zinc-800/80 rounded-xl p-5 shadow-inner relative flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">English (ภาษาอังกฤษ)</h3>
                {translateMutation.data && !translateMutation.isPending && (
                  <button onClick={() => copyText(translateMutation.data.lang1, 1)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
                    {copied1 ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <div className="flex-1">
                {translateMutation.isPending ? (
                  <div className="flex items-center gap-2 text-zinc-600 text-sm animate-pulse"><Loader2 className="w-4 h-4 animate-spin" /> Processing...</div>
                ) : translateMutation.isError ? (
                  <span className="text-red-400/80 text-sm">Error loading data.</span>
                ) : translateMutation.data ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-zinc-200 text-base leading-relaxed whitespace-pre-wrap">
                    {translateMutation.data.lang1}
                  </motion.div>
                ) : (
                  <span className="text-zinc-700 text-sm italic">Result will appear here...</span>
                )}
              </div>
            </div>

            {/* กล่องที่ 2 (Kam Muang) */}
            <div className="bg-[#09090b] border border-zinc-800/80 rounded-xl p-5 shadow-inner relative flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Kam Muang (คำเมือง)</h3>
                {translateMutation.data && !translateMutation.isPending && (
                  <button onClick={() => copyText(translateMutation.data.lang2, 2)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
                    {copied2 ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <div className="flex-1">
                {translateMutation.isPending ? (
                  <div className="flex items-center gap-2 text-zinc-600 text-sm animate-pulse"><Loader2 className="w-4 h-4 animate-spin" /> Processing...</div>
                ) : translateMutation.isError ? (
                  <span className="text-red-400/80 text-sm">Error loading data.</span>
                ) : translateMutation.data ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-orange-400/90 text-base leading-relaxed whitespace-pre-wrap font-medium">
                    {translateMutation.data.lang2}
                  </motion.div>
                ) : (
                  <span className="text-zinc-700 text-sm italic">Result will appear here...</span>
                )}
              </div>
            </div>

          </div>

          {/* เวลาในการประมวลผล */}
          <AnimatePresence>
            {translateMutation.data && !translateMutation.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center mt-4">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium bg-zinc-900/50 px-3 py-1.5 rounded-full border border-zinc-800/50">
                  <Clock className="w-3.5 h-3.5" />
                  Processed in {translateMutation.data.time} seconds
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  )
}

export default App