const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Requirement: CORS header: Access-Control-Allow-Origin: *
app.use(cors());

// Requirement: Build a GET endpoint at /api/classify
app.get('/api/classify', async (req, res) => {
    try {
        const { name } = req.query;

        // Requirement: Missing or empty name returns 400 Bad Request
        if (!name || name.trim() === '') {
            return res.status(400).json({
                status: "error",
                message: "Name is required"
            });
        }

        // Requirement: Non-string name returns 422 Unprocessable Entity
        // (Prevents Express from parsing ?name[]=foo as an array)
        if (typeof name !== 'string') {
            return res.status(422).json({
                status: "error",
                message: "Name must be a string"
            });
        }

        // Call the Genderize API
        const genderizeUrl = `https://api.genderize.io/?name=${encodeURIComponent(name)}`;
        const response = await axios.get(genderizeUrl);
        const data = response.data;

        // Requirement: Genderize edge cases (gender: null or count: 0)
        if (data.gender === null || data.count === 0) {
            return res.status(404).json({
                status: "error",
                message: "No prediction available for the provided name"
            });
        }

        // Requirement: Extract and rename count to sample_size
        const sample_size = data.count;
        const probability = data.probability;
        const gender = data.gender;

        // Requirement: Compute is_confident (probability >= 0.7 AND sample_size >= 100)
        const is_confident = (probability >= 0.7 && sample_size >= 100);

        // Requirement: Generate processed_at (UTC, ISO 8601)
        const processed_at = new Date().toISOString();

        // Requirement: Expected response format
        return res.status(200).json({
            status: "success",
            data: {
                name: data.name,
                gender: gender,
                probability: probability,
                sample_size: sample_size,
                is_confident: is_confident,
                processed_at: processed_at
            }
        });

    } catch (error) {
        // Requirement: Status codes 500/502 where appropriate
        console.error("API Error:", error.message);
        return res.status(502).json({
            status: "error",
            message: "Failed to communicate with the external API"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});