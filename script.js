import fs from "fs";
import path from "path";

const ROOT = "node-mongo-crud-ts";

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.trim());
};

console.log("🚀 Creating FULL TypeScript CRUD project with Postman...");

/* ================= ROOT FILES ================= */

write(`${ROOT}/package.json`, `
{
  "name": "node-mongo-crud-ts",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "ts-node-dev src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.0",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.0.3"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/node": "^20.11.30",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.3.3"
  }
}
`);

write(`${ROOT}/tsconfig.json`, `
{
  "compilerOptions": {
    "target": "ES2021",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true
  }
}
`);

write(`${ROOT}/.env.example`, `
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/advanced_ts
JWT_SECRET=supersecret
`);

/* ================= CONFIG ================= */

write(`${ROOT}/src/config/env.config.ts`, `
import dotenv from "dotenv";
dotenv.config();

export default {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI!,
  JWT_SECRET: process.env.JWT_SECRET!
};
`);

write(`${ROOT}/src/config/db.config.ts`, `
import mongoose from "mongoose";
import env from "./env.config.js";

export default async () => {
  await mongoose.connect(env.MONGO_URI);
  console.log("✅ MongoDB connected");
};
`);

/* ================= MIDDLEWARES ================= */

write(`${ROOT}/src/middlewares/auth.middleware.ts`, `
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.config.js";

export default (req: any, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  req.user = jwt.verify(token, env.JWT_SECRET);
  next();
};
`);

write(`${ROOT}/src/middlewares/error.middleware.ts`, `
import { Request, Response, NextFunction } from "express";

export default (err: any, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    message: err.message
  });
};
`);

/* ================= APP & SERVER ================= */

write(`${ROOT}/src/app.ts`, `
import express from "express";
import cors from "cors";

import userRoutes from "./modules/user/user.routes.js";
import productRoutes from "./modules/product/product.routes.js";
import userProductRoutes from "./modules/userProduct/userProduct.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/user-products", userProductRoutes);

app.use(errorMiddleware);

export default app;
`);

write(`${ROOT}/src/server.ts`, `
import app from "./app.js";
import connectDB from "./config/db.config.js";
import env from "./config/env.config.js";

(async () => {
  await connectDB();
  app.listen(env.PORT, () =>
    console.log("🚀 Server running on", env.PORT)
  );
})();
`);

/* ================= BASE REPOSITORY ================= */

write(`${ROOT}/src/common/base.repository.ts`, `
import { Model, FilterQuery } from "mongoose";

export class BaseRepository<T> {
  constructor(protected model: Model<T>) {}

  create(data: Partial<T>) {
    return this.model.create(data);
  }

  find(filter: FilterQuery<T> = {}) {
    return this.model.find(filter);
  }

  findOne(filter: FilterQuery<T>) {
    return this.model.findOne(filter);
  }

  update(id: string, data: Partial<T>) {
    return this.model.findByIdAndUpdate(id, data, { new: true });
  }

  delete(id: string) {
    return this.model.findByIdAndDelete(id);
  }
}
`);

/* ================= USER MODULE ================= */

write(`${ROOT}/src/modules/user/user.model.ts`, `
import mongoose, { Schema } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  password: string;
}

const schema = new Schema<IUser>({
  name: String,
  email: { type: String, unique: true },
  password: String
}, { timestamps: true });

export default mongoose.model<IUser>("User", schema);
`);

write(`${ROOT}/src/modules/user/user.repository.ts`, `
import User, { IUser } from "./user.model.js";
import { BaseRepository } from "../../common/base.repository.js";

class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }

  findByEmail(email: string) {
    return this.model.findOne({ email });
  }
}

export default new UserRepository();
`);

write(`${ROOT}/src/modules/user/user.service.ts`, `
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import repo from "./user.repository.js";
import env from "../../config/env.config.js";

class UserService {
  async register(data: any) {
    data.password = await bcrypt.hash(data.password, 10);
    return repo.create(data);
  }

  async login(email: string, password: string) {
    const user = await repo.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new Error("Invalid credentials");

    return jwt.sign({ id: user._id }, env.JWT_SECRET);
  }
}

export default new UserService();
`);

write(`${ROOT}/src/modules/user/user.controller.ts`, `
import { Request, Response } from "express";
import service from "./user.service.js";

export const register = async (req: Request, res: Response) =>
  res.status(201).json(await service.register(req.body));

export const login = async (req: Request, res: Response) =>
  res.json({ token: await service.login(req.body.email, req.body.password) });
`);

write(`${ROOT}/src/modules/user/user.routes.ts`, `
import { Router } from "express";
import { register, login } from "./user.controller.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);

export default router;
`);

/* ================= PRODUCT MODULE ================= */

write(`${ROOT}/src/modules/product/product.model.ts`, `
import mongoose, { Schema } from "mongoose";

export interface IProduct {
  title: string;
  price: number;
  stock: number;
}

const schema = new Schema<IProduct>({
  title: String,
  price: Number,
  stock: Number
}, { timestamps: true });

export default mongoose.model<IProduct>("Product", schema);
`);

write(`${ROOT}/src/modules/product/product.repository.ts`, `
import Product, { IProduct } from "./product.model.js";
import { BaseRepository } from "../../common/base.repository.js";

export default new BaseRepository<IProduct>(Product);
`);

write(`${ROOT}/src/modules/product/product.service.ts`, `
import repo from "./product.repository.js";
export default repo;
`);

write(`${ROOT}/src/modules/product/product.controller.ts`, `
import { Request, Response } from "express";
import service from "./product.service.js";

export const create = async (req: Request, res: Response) =>
  res.status(201).json(await service.create(req.body));

export const list = async (req: Request, res: Response) =>
  res.json(await service.find());

export const update = async (req: Request, res: Response) =>
  res.json(await service.update(req.params.id, req.body));

export const remove = async (req: Request, res: Response) =>
  res.json(await service.delete(req.params.id));
`);

write(`${ROOT}/src/modules/product/product.routes.ts`, `
import { Router } from "express";
import * as c from "./product.controller.js";

const router = Router();
router.post("/", c.create);
router.get("/", c.list);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

export default router;
`);

/* ================= USER PRODUCT MODULE ================= */

write(`${ROOT}/src/modules/userProduct/userProduct.model.ts`, `
import mongoose, { Schema, Types } from "mongoose";

export interface IUserProduct {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
}

const schema = new Schema<IUserProduct>({
  userId: { type: Schema.Types.ObjectId, ref: "User" },
  productId: { type: Schema.Types.ObjectId, ref: "Product" },
  quantity: Number
}, { timestamps: true });

schema.index({ userId: 1, productId: 1 }, { unique: true });

export default mongoose.model<IUserProduct>("UserProduct", schema);
`);

write(`${ROOT}/src/modules/userProduct/userProduct.repository.ts`, `
import Model from "./userProduct.model.js";

export default {
  add(userId: string, productId: string, quantity: number) {
    return Model.findOneAndUpdate(
      { userId, productId },
      { $inc: { quantity } },
      { upsert: true, new: true }
    );
  },
  findByUser(userId: string) {
    return Model.find({ userId }).populate("productId");
  }
};
`);

write(`${ROOT}/src/modules/userProduct/userProduct.service.ts`, `
import repo from "./userProduct.repository.js";

class Service {
  add(userId: string, productId: string, quantity: number) {
    return repo.add(userId, productId, quantity);
  }

  list(userId: string) {
    return repo.findByUser(userId);
  }
}

export default new Service();
`);

write(`${ROOT}/src/modules/userProduct/userProduct.controller.ts`, `
import { Request, Response } from "express";
import service from "./userProduct.service.js";

export const add = async (req: any, res: Response) =>
  res.json(await service.add(req.user.id, req.body.productId, req.body.quantity));

export const list = async (req: any, res: Response) =>
  res.json(await service.list(req.user.id));
`);

write(`${ROOT}/src/modules/userProduct/userProduct.routes.ts`, `
import { Router } from "express";
import * as c from "./userProduct.controller.js";
import auth from "../../middlewares/auth.middleware.js";

const router = Router();
router.post("/", auth, c.add);
router.get("/", auth, c.list);

export default router;
`);

/* ================= POSTMAN COLLECTION ================= */


write(`${ROOT}/postman/Node-Mongo-CRUD-TS.postman_collection.json`, `
{
  "info": {
    "name": "Node Mongo CRUD TS - Full Demo",
    "description": "Complete API demo for User, Product, UserProduct with JWT",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    { "key": "baseUrl", "value": "http://localhost:5000" },
    { "key": "token", "value": "" },
    { "key": "productId", "value": "" }
  ],
  "item": [
    {
      "name": "User",
      "item": [
        {
          "name": "Register User",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "url": "{{baseUrl}}/api/users/register",
            "body": {
              "mode": "raw",
              "raw": "{\\n  \\"name\\": \\"Demo User\\",\\n  \\"email\\": \\"demo@test.com\\",\\n  \\"password\\": \\"password123\\"\\n}"
            }
          }
        },
        {
          "name": "Login User",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "url": "{{baseUrl}}/api/users/login",
            "body": {
              "mode": "raw",
              "raw": "{\\n  \\"email\\": \\"demo@test.com\\",\\n  \\"password\\": \\"password123\\"\\n}"
            }
          },
          "event": [
            {
              "listen": "test",
              "script": {
                "exec": [
                  "const res = pm.response.json();",
                  "pm.environment.set('token', res.token);"
                ]
              }
            }
          ]
        }
      ]
    },
    {
      "name": "Product",
      "item": [
        {
          "name": "Create Product",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "url": "{{baseUrl}}/api/products",
            "body": {
              "mode": "raw",
              "raw": "{\\n  \\"title\\": \\"MacBook Pro\\",\\n  \\"price\\": 150000,\\n  \\"stock\\": 5\\n}"
            }
          },
          "event": [
            {
              "listen": "test",
              "script": {
                "exec": [
                  "const res = pm.response.json();",
                  "pm.environment.set('productId', res._id);"
                ]
              }
            }
          ]
        },
        {
          "name": "Get All Products",
          "request": {
            "method": "GET",
            "url": "{{baseUrl}}/api/products"
          }
        },
        {
          "name": "Update Product",
          "request": {
            "method": "PUT",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "url": "{{baseUrl}}/api/products/{{productId}}",
            "body": {
              "mode": "raw",
              "raw": "{\\n  \\"price\\": 140000\\n}"
            }
          }
        },
        {
          "name": "Delete Product",
          "request": {
            "method": "DELETE",
            "url": "{{baseUrl}}/api/products/{{productId}}"
          }
        }
      ]
    },
    {
      "name": "User Product",
      "item": [
        {
          "name": "Add Product To User",
          "request": {
            "method": "POST",
            "header": [
              { "key": "Content-Type", "value": "application/json" },
              { "key": "Authorization", "value": "Bearer {{token}}" }
            ],
            "url": "{{baseUrl}}/api/user-products",
            "body": {
              "mode": "raw",
              "raw": "{\\n  \\"productId\\": \\"{{productId}}\\",\\n  \\"quantity\\": 2\\n}"
            }
          }
        },
        {
          "name": "Get User Products",
          "request": {
            "method": "GET",
            "header": [
              { "key": "Authorization", "value": "Bearer {{token}}" }
            ],
            "url": "{{baseUrl}}/api/user-products"
          }
        }
      ]
    }
  ]
}
`);

console.log("✅ FULL & FINAL PROJECT CREATED SUCCESSFULLY");
