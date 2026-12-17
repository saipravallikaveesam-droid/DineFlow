import express from 'express';
import 'express-async-errors';
import dineRoutes from './routes/dineRoutes.js';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Resolve paths for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Standard Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Welcome API Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to the Strict MERN Hackathon API Foundation!'
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api', dineRoutes);

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
