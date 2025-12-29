//TSAcademy Assignment - Building a Simple RESTful API with Express.js

const express = require('express');
const { StatusCodes } = require('http-status-codes');
const app = express();
const PORT = 3000;
// I added this in order to parse json back to the frontend consuimg this api
app.use(express.json());
let apibase = "api/v1/product"

// Using a JavaScript array to simulate an in-memory storage for products
let products = [
    { id: 1, name: "Laptop", price: 999 },
    { id: 2, name: "Mouse", price: 25 }
];
// 1. GET ALL PRODUCTS API CONCATINATING THE BASE API
// Example: api/v1/product/products
app.get(apibase.concat("/products"), (req, res) => {
    res.json(products);
});

// 2. GET Product by ID API CONCATINATING THE BASE API
// Example: api/v1/product/products/1
app.get(apibase.concat('/products/:id'), (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(StatusCodes.NOT_FOUND).send('Product not found');
    res.json(product);
});
// 3. POST Create a Product
// Example: api/v1/product/products
app.post(apibase.concat('/products'), (req, res) => {
    const newProduct = {
        id: products.length + 1,
        name: req.body.name,
        price: req.body.price
    };
    products.push(newProduct);
    res.status(StatusCodes.CREATED).json(newProduct);
});

// 4. PUT Update a Product
// Example: api/v1/product/products/1
app.put(apibase.concat('/products/:id'), (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(StatusCodes.NOT_FOUND).send('Product not found');
    product.name = req.body.name || product.name;
    product.price = req.body.price || product.price;
    res.json(product);
});

// 5. DELETE a Product
// Example: api/v1/product/products/1
app.delete(apibase.concat('/products/:id'), (req, res) => {
    const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
    if (productIndex === -1) return res.status(StatusCodes.NOT_FOUND).send('Product not found');

    const deletedProduct = products.splice(productIndex, 1);
    res.json(deletedProduct);
});

app.listen(PORT, () => {
    console.log(`TSAcademy Assignment Server running on http://localhost:${PORT}`);
});