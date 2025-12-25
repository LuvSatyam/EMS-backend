const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const Leave = require("../models/Leave");
const Employee = require("../models/Employee");





const router = express.Router();

/**
 * EMPLOYEE: Apply for Leave
 */
router.post(
  "/apply",
  authMiddleware,
  async (req, res) => {
    try {
      const { fromDate, toDate, reason } = req.body;

      if (!fromDate || !toDate || !reason) {
        return res.status(400).json({
          message: "All fields are required",
        });
      }

      // find employee linked to logged-in user
      const employee = await Employee.findOne({
        userId: req.user.id,
      });

      if (!employee) {
        return res.status(404).json({
          message: "Employee profile not found",
        });
      }

      // create leave request
      const leave = new Leave({
        employeeId: employee._id,
        fromDate,
        toDate,
        reason,
      });

      await leave.save();

      res.status(201).json({
        message: "Leave request submitted successfully",
        leave,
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
 * EMPLOYEE: View Own Leave Requests
 */
router.get(
  "/me",
  authMiddleware,
  async (req, res) => {
    try {
      const employee = await Employee.findOne({
        userId: req.user.id,
      });

      if (!employee) {
        return res.status(404).json({
          message: "Employee profile not found",
        });
      }

      const leaves = await Leave.find({
        employeeId: employee._id,
      }).sort({ createdAt: -1 });

      res.json({
        message: "Leave history fetched successfully",
        leaves,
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
 * ADMIN: View All Leave Requests
 */
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const leaves = await Leave.find()
        .populate({
          path: "employeeId",
          populate: {
            path: "userId",
            select: "name email",
          },
        })
        .sort({ createdAt: -1 });

      res.json({
        message: "All leave requests fetched successfully",
        leaves,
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
 * ADMIN: Approve or Reject Leave
 */
router.put(
  "/:id/status",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["Approved", "Rejected"].includes(status)) {
        return res.status(400).json({
          message: "Invalid status value",
        });
      }

      const leave = await Leave.findById(req.params.id);

      if (!leave) {
        return res.status(404).json({
          message: "Leave request not found",
        });
      }

      leave.status = status;
      await leave.save();

      res.json({
        message: `Leave ${status.toLowerCase()} successfully`,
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
