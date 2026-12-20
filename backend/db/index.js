const mongoose = require('mongoose')
const config = require('../config/index.js')

// Log only the host and database name — never the credentials embedded in the URI.
const describeMongoTarget = (uri) => {
    if (!uri) return "(not configured)"
    try {
        const { host, pathname } = new URL(uri)
        const dbName = (pathname || "").replace(/^\//, "")
        return dbName ? `${host}/${dbName}` : host
    } catch (err) {
        return "(unparseable URI)"
    }
}

console.log("Mongo target:", describeMongoTarget(config.mongoDBUri))

let connection = mongoose.connect(config.mongoDBUri)

mongoose.connection.on('connected', () => {
    console.log("DB connected successfully.")
})

mongoose.connection.on('error', err => {
    console.log("DB ERROR:", err.message)
})

module.exports = connection