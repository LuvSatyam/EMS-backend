const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const roleMiddleware = require("../middleware/roleMiddleware");


const router = express.Router();

/**
 * EMPLOYEE: Mark Attendance (Today)
 */
router.post(
  "/mark",
  authMiddleware,
  async (req, res) => {
    try {
      // find employee linked to logged-in user
      const employee = await Employee.findOne({
        userId: req.user.id,
      });

      if (!employee) {
        return res.status(404).json({
          message: "Employee profile not found",
        });
      }

      // get today's date (00:00 time)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // create attendance
      const attendance = new Attendance({
        employeeId: employee._id,
        date: today,
        status: "Present",
      });

      await attendance.save();

      res.status(201).json({
        message: "Attendance marked successfully",
      });
    } catch (error) {
      // duplicate attendance (unique index error)
      if (error.code === 11000) {
        return res.status(400).json({
          message: "Attendance already marked for today",
        });
      }

      res.status(500).json({
        message: "Server error",
        error: error.message,
      });
    }
  }
);


/**
 * EMPLOYEE: View Own Attendance
 */
router.get(
  "/me",
  authMiddleware,
  async (req, res) => {
    try {
      // find employee linked to user
      const employee = await Employee.findOne({
        userId: req.user.id,
      });

      if (!employee) {
        return res.status(404).json({
          message: "Employee profile not found",
        });
      }

      // get attendance records
      const attendance = await Attendance.find({
        employeeId: employee._id,
      }).sort({ date: -1 });

      res.json({
        message: "Attendance fetched successfully",
        attendance,
      });
    } catch (error) {
      res.status(500).json({
        message: "Server error",
        error: error.message,
      });
    }
  }
);


/**
 * ADMIN: View All Attendance
 */
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const attendance = await Attendance.find()
        .populate({
          path: "employeeId",
          populate: {
            path: "userId",
            select: "name email",
          },
        })
        .sort({ date: -1 });

      res.json({
        message: "All attendance fetched successfully",
        attendance,
      });
    } catch (error) {
      res.status(500).json({
        message: "Server error",
        error: error.message,
      });
    }
  }
);

module.exports = router;
