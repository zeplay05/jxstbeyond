import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, ImagePlus, KeyRound, Send, X } from 'lucide-react'
import { api } from '../api'

export default function JoinRequestModal({ open, onClose, hasPassword, roles }) {
  const [step, setStep] = useState(hasPassword ? 'password' : 'form')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    name: '',
    username: '',
    preferredRole: 'MEMBERS',
    imageUrl: '',
    facebook: '',
    instagram: '',
    tiktok: '',
    kick: '',
    youtube: '',
    note: '',
  })

  if (!open) return null

  const handleClose = () => {
    setError('')
    setStep(hasPassword ? 'password' : 'form')
    onClose()
  }

  const handleVerifyPassword = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.verifyRequestPassword(password)
      setStep('form')
    } catch (err) {
      setError(err.message || 'รหัสผ่านไม่ถูกต้อง')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('ขนาดรูปภาพต้องไม่เกิน 5MB')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxDim = 512
        let { width, height } = img
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        setForm((prev) => ({ ...prev, imageUrl: canvas.toDataURL('image/jpeg', 0.85) }))
      }
      img.src = String(ev.target?.result || '')
    }
    reader.readAsDataURL(file)
  }

  const handleSubmitForm = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.submitJoinRequest({
        ...form,
        password,
      })
      setStep('done')
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดในการส่งคำขอ')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={handleClose}
    >
      <div
        className="surface-card animate-fade-in"
        style={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 18,
          padding: 28,
          position: 'relative',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderColor: 'rgba(228,228,231,0.16)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 18,
            right: 18,
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--silver-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={16} />
        </button>

        {step === 'password' && (
          <form onSubmit={handleVerifyPassword}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--silver-bright)',
                marginBottom: 18,
              }}
            >
              <KeyRound size={20} />
            </div>

            <h2
              style={{
                fontSize: '1.2rem',
                fontWeight: 600,
                color: 'var(--silver-bright)',
                marginBottom: 6,
              }}
            >
              ส่งคำขอเข้าร่วม
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--silver-muted)', marginBottom: 22 }}>
              กรอกรหัสผ่านเพื่อเข้าสู่แบบฟอร์ม
            </p>

            <label
              style={{
                display: 'block',
                fontSize: '0.8rem',
                color: 'var(--silver-mid)',
                marginBottom: 8,
              }}
            >
              รหัสผ่าน
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="กรอกรหัสผ่าน..."
              className="input-minimal"
              autoFocus
              required
            />

            {error && (
              <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: 10 }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-silver"
              style={{
                width: '100%',
                padding: '11px 18px',
                marginTop: 20,
                fontSize: '0.875rem',
              }}
            >
              <span>{loading ? 'กำลังตรวจสอบ...' : 'ยืนยันรหัสผ่าน'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {step === 'form' && (
          <form onSubmit={handleSubmitForm} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ textAlign: 'center', marginBottom: 4 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.32)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbbf24',
                  margin: '0 auto 14px',
                }}
              >
                <ClipboardList size={21} />
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
                กรอกข้อมูลของคุณ
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--silver-muted)', marginTop: 4 }}>
                แอดมินจะตรวจสอบและยืนยันคำขอของคุณ
              </p>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--silver-mid)', marginBottom: 6, letterSpacing: '0.04em' }}>
                ชื่อ FACEBOOK <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value, username: e.target.value })}
                placeholder="ชื่อที่แสดงบน Facebook..."
                className="input-minimal"
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--silver-mid)', marginBottom: 6, letterSpacing: '0.04em' }}>
                ลิงก์ FACEBOOK <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="url"
                value={form.facebook}
                onChange={(e) => setForm({ ...form, facebook: e.target.value })}
                placeholder="https://facebook.com/..."
                className="input-minimal"
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--silver-mid)', marginBottom: 8, letterSpacing: '0.04em' }}>
                รูปโปรไฟล์ (ไม่บังคับ)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 14px',
                    borderRadius: 10,
                    background: 'rgba(56, 189, 248, 0.12)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    color: '#7dd3fc',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <ImagePlus size={15} />
                  <span>เลือกรูปจากเครื่อง / มือถือ</span>
                  <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                </label>

                {form.imageUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={form.imageUrl}
                      alt="Preview"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        objectFit: 'cover',
                        border: '1px solid rgba(255,255,255,0.2)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                      style={{
                        background: 'rgba(239,68,68,0.14)',
                        border: '1px solid rgba(239,68,68,0.3)',
                        color: '#f87171',
                        borderRadius: 8,
                        padding: '4px 8px',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      ลบ
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--silver-mid)', marginBottom: 6, letterSpacing: '0.04em' }}>
                หมายเหตุ (ไม่บังคับ)
              </label>
              <textarea
                rows={3}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="ข้อมูลเพิ่มเติมที่ต้องการแจ้ง..."
                className="input-minimal"
                style={{ resize: 'vertical' }}
              />
            </div>

            {error && <p style={{ color: '#f87171', fontSize: '0.8rem' }}>{error}</p>}

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => (hasPassword ? setStep('password') : handleClose())}
                className="btn-ghost"
                style={{
                  padding: '11px 16px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  borderRadius: 10,
                }}
              >
                <ArrowLeft size={14} />
                <span>ย้อนกลับ</span>
              </button>

              <button
                type="submit"
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '11px 18px',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  borderRadius: 10,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#09090b',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 6px 20px rgba(245, 158, 11, 0.25)',
                }}
              >
                <Send size={14} />
                <span>{loading ? 'กำลังส่งคำขอ...' : 'ส่งคำขอเข้าร่วม'}</span>
              </button>
            </div>
          </form>
        )}

        {step === 'done' && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <CheckCircle2
              size={44}
              style={{ color: 'var(--silver-bright)', margin: '0 auto 14px' }}
            />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>
              ส่งคำขอเรียบร้อยแล้ว
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--silver-muted)', marginBottom: 22 }}>
              คำขอของคุณถูกส่งไปยังระบบหลังบ้านแล้ว รอแอดมินตรวจสอบและอนุมัติ
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="btn-silver"
              style={{ padding: '10px 26px', fontSize: '0.85rem' }}
            >
              ปิดหน้าต่าง
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
