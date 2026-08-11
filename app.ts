import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import pinoHttp from 'pino-http'
import swaggerUi from 'swagger-ui-express'
import logger from './src/logger'
import authRoutes from './src/routes/auth.routes'
import announcementsRoutes from './src/routes/announcements.routes'
import { getOpenApiDocumentation } from './src/openapi'
import { notFoundHandler, errorHandler } from './src/middleware/errorHandler'

const app = express()

app.use(helmet())

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

logger.info({ allowedOrigins }, 'CORS allowed origins loaded from .env')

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

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(getOpenApiDocumentation()))

app.use('/auth', authRoutes)
app.use('/announcements', announcementsRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`)
  logger.info(`API docs available at http://localhost:${PORT}/api-docs`)
})

export default app