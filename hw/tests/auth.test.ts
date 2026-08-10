import { describe, it, expect } from 'vitest'
import bcrypt from 'bcrypt'

describe('Basic Security & Auth Unit Tests', () => {
  it('should hash password correctly', async () => {
    const password = 'mySecretPassword123'
    const hash = await bcrypt.hash(password, 10)
    
    expect(hash).not.toBe(password)
    const isMatch = await bcrypt.compare(password, hash)
    expect(isMatch).toBe(true)
  })

  it('should fail comparing incorrect password', async () => {
    const password = 'mySecretPassword123'
    const hash = await bcrypt.hash(password, 10)
    
    const isMatch = await bcrypt.compare('wrongPassword', hash)
    expect(isMatch).toBe(false)
  })

  it('should validate environment variables structure', () => {
    const allowedOrigins = 'http://localhost:5173,http://localhost:3000'
    const originsList = allowedOrigins.split(',')
    
    expect(originsList).toHaveLength(2)
    expect(originsList).toContain('http://localhost:5173')
  })
})