import mongoose from "mongoose";

const koneksi = async () => {
    try {
        await mongoose.connect(process.env.URI);
        console.log("database konek");
    } catch (error) {
        console.error("database gagal konek:", error.message);
        process.exit(1);
    }
};

export default koneksi;