// TSAcademy Assignment - RESTful API with JWT, Role-Based Auth, Cloudinary Image Upload, and External API

require('dotenv').config();

const express = require('express');
const { StatusCodes } = require('http-status-codes');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const streamifier = require('streamifier');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ----------------- CLOUDINARY SETUP -----------------
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer in-memory storage for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ----------------- DATA -----------------
let apibase = "api/v1/product";

let products = [
    { id: 1, name: "Laptop", price: 999, imageUrl: "" },
    { id: 2, name: "Mouse", price: 25, imageUrl: "" }
];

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

let externalData = [];

// ----------------- AUTH & AUTHORIZATION -----------------

// Login endpoint
app.post("/api/v1/auth/login", (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);
    if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Invalid credentials");

    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) return res.status(StatusCodes.UNAUTHORIZED).send("Invalid credentials");

    const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );
    res.json({ token });
});

// Middleware used to authenticate JWT tokens
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(StatusCodes.UNAUTHORIZED).send("Token required");

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(StatusCodes.FORBIDDEN).send("Invalid token");
        req.user = user;
        next();
    });
}

// Middleware to authorize certain roles
function authorizeRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) return res.status(StatusCodes.FORBIDDEN).send("Access denied");
        next();
    };
}

// ----------------- PRODUCT APIs -----------------

// GET ALL PRODUCTS
app.get(apibase.concat("/products"), authenticateToken, (req, res) => {
    res.json(products);
});

// GET PRODUCT BY ID
app.get(apibase.concat('/products/:id'), authenticateToken, (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(StatusCodes.NOT_FOUND).send('Product not found');
    res.json(product);
});

// POST CREATE PRODUCT (ADMIN ONLY + IMAGE UPLOAD)
app.post(
    apibase.concat('/products'),
    authenticateToken,
    authorizeRole("admin"),
    upload.single('image'),
    async (req, res) => {
        try {
            let imageUrl = "";

            if (req.file) {
                // Use a Promise wrapper for Cloudinary upload_stream
                const uploadResult = await new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        { folder: "products" },
                        (error, result) => {
                            if (error) reject(error);
                            else resolve(result);
                        }
                    );
                    streamifier.createReadStream(req.file.buffer).pipe(stream);
                });
                imageUrl = uploadResult.secure_url;
            }

            const newProduct = {
                id: products.length + 1,
                name: req.body.name,
                price: req.body.price,
                imageUrl
            };
            products.push(newProduct);
            res.status(StatusCodes.CREATED).json(newProduct);
        } catch (error) {
            console.error(error);
            res.status(StatusCodes.INTERNAL_SERVER_ERROR).send("Error uploading image");
        }
    }
);

// PUT UPDATE PRODUCT (ADMIN ONLY)
app.put(
    apibase.concat('/products/:id'),
    authenticateToken,
    authorizeRole("admin"),
    upload.single('image'),
    async (req, res) => {
        try {
            const product = products.find(p => p.id === parseInt(req.params.id));
            if (!product) return res.status(StatusCodes.NOT_FOUND).send('Product not found');

            product.name = req.body.name || product.name;
            product.price = req.body.price || product.price;

            if (req.file) {
                const uploadResult = await new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        { folder: "products" },
                        (error, result) => {
                            if (error) reject(error);
                            else resolve(result);
                        }
                    );
                    streamifier.createReadStream(req.file.buffer).pipe(stream);
                });
                product.imageUrl = uploadResult.secure_url;
            }

            res.json(product);
        } catch (error) {
            console.error(error);
            res.status(StatusCodes.INTERNAL_SERVER_ERROR).send("Error uploading image");
        }
    }
);

// DELETE PRODUCT (ADMIN ONLY)
app.delete(
    apibase.concat('/products/:id'),
    authenticateToken,
    authorizeRole("admin"),
    (req, res) => {
        const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
        if (productIndex === -1) return res.status(StatusCodes.NOT_FOUND).send('Product not found');

        const deletedProduct = products.splice(productIndex, 1);
        res.json(deletedProduct);
    }
);

app.get(apibase.concat("/external"), async (req, res) => {
    try {
        const response = await axios.get('https://jsonplaceholder.typicode.com/todos/1');
        const mappedData = {
            id: response.data.id,
            title: response.data.title,
            completed: response.data.completed
        };

        externalData.push(mappedData); // save in-memory
        res.json(mappedData);
    } catch (error) {
        console.error(error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).send("Failed to fetch external API");
    }
});

// ----------------- START SERVER -----------------
app.listen(PORT, () => {
    console.log(`TSAcademy Assignment Server running on http://localhost:${PORT}`);
});