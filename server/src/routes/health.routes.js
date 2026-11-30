import { Router } from "express";
import HTTP_STATUS from "../constants/httpStatusCodes.js";



const router = Router()

router.get("/", (req, res) => {
    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: "EduCore API is running",
    })
})

export default router;