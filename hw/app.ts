import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import pinoHttp from 'pino-http'
import logger from './logger'
import authRoutes from './routes/auth.routes'
import announcementsRoutes from './routes/announcements.routes'

const app = express()

app.use(helmet())

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',')
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error('Not allowed by CORS'))
      }
    },
  })
)

app.use(pinoHttp({ logger }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/auth', authRoutes)
app.use('/announcements', announcementsRoutes)

export default app