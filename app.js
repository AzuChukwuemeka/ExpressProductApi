// TSAcademy Assignment - Building a Simple RESTful API with Express.js
// Extended with JWT Authentication, Role-Based Authorization, and Environment Variables

require('dotenv').config();

const express = require('express');
const { StatusCodes } = require('http-status-codes');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

let apibase = "api/v1/product";

// Used Javascript array to try to simulate users
let products = [
    { id: 1, name: "Laptop", price: 999 },
    { id: 2, name: "Mouse", price: 25 }
];

// Simulated users with roles
let users = [
    {
        id: 1,
        username: "admin",
        password: bcrypt.hashSync("admin123", 8),
        role: "admin"
    },
    {
        id: 2,
        username: "Chukwuemeka",
        password: bcrypt.hashSync("user123", 8),
        role: "user"
    }
];

// ================= AUTH & AUTHORIZATION =================

// The endpoint that generates a jwt
app.post("/api/v1/auth/login", (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);
    if (!user) {
        return res.status(StatusCodes.UNAUTHORIZED).send("Invalid credentials");
    }
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
        return res.status(StatusCodes.UNAUTHORIZED).send("Invalid credentials");
    }
    const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );
    res.json({ token });
});

// Middleware to validate JWT
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(StatusCodes.UNAUTHORIZED).send("Token required");
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(StatusCodes.FORBIDDEN).send("Invalid token");
        }
        req.user = user;
        next();
    });
}

// Middleware for role-based access
function authorizeRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) {
            return res.status(StatusCodes.FORBIDDEN).send("Access denied");
        }
        next();
    };
}

// ================= PRODUCT APIs =================

// 1. GET ALL PRODUCTS
// Example: api/v1/product/products
app.get(apibase.concat("/products"), authenticateToken, (req, res) => {
    res.json(products);
});

// 2. GET Product by ID
// Example: api/v1/product/products/1
app.get(apibase.concat('/products/:id'), authenticateToken, (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) {
        return res.status(StatusCodes.NOT_FOUND).send('Product not found');
    }
    res.json(product);
});

// 3. POST Create a Product (ADMIN ONLY)
app.post(
    apibase.concat('/products'),
    authenticateToken,
    authorizeRole("admin"),
    (req, res) => {
        const newProduct = {
            id: products.length + 1,
            name: req.body.name,
            price: req.body.price
        };
        products.push(newProduct);
        res.status(StatusCodes.CREATED).json(newProduct);
    }
);

// 4. PUT Update a Product (ADMIN ONLY)
app.put(
    apibase.concat('/products/:id'),
    authenticateToken,
    authorizeRole("admin"),
    (req, res) => {
        const product = products.find(p => p.id === parseInt(req.params.id));
        if (!product) {
            return res.status(StatusCodes.NOT_FOUND).send('Product not found');
        }

        product.name = req.body.name || product.name;
        product.price = req.body.price || product.price;
        res.json(product);
    }
);

// 5. DELETE a Product (ADMIN ONLY)
app.delete(
    apibase.concat('/products/:id'),
    authenticateToken,
    authorizeRole("admin"),
    (req, res) => {
        const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
        if (productIndex === -1) {
            return res.status(StatusCodes.NOT_FOUND).send('Product not found');
        }

        const deletedProduct = products.splice(productIndex, 1);
        res.json(deletedProduct);
    }
);

app.listen(PORT, () => {
    console.log(`TSAcademy Assignment Server running on http://localhost:${PORT}`);
});