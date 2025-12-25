const express = require("express");
const bcrypt = require("bcryptjs");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const Employee = require("../models/Employee");
const User = require("../models/User");

const router = express.Router();

/**
 ADMIN: CREATE EMPLOYEE (USER + PROFILE)
 */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        department,
        designation,
        phone,
        address,
      } = req.body;

      // validation
      if (!name || !email || !password || !department || !designation) {
        return res.status(400).json({
          message: "Required field missing",
        });
      }

      // check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          message: "User already exists",
        });
      }

      // hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // create user (employee role)
      const user = new User({
        name,
        email,
        password: hashedPassword,
        role: "employee",
      });

      await user.save();

      // create employee profile
      const employee = new Employee({
        userId: user._id,
        department,
        designation,
        phone,
        address,
      });

      await employee.save();

      res.status(201).json({
        message: "Employee created successfully",
        employee,
      });
    } catch (error) {
      console.error("Create employee error:", error);
      res.status(500).json({
        message: "Server error",
        error: error.message,
      });
    }
  }
);

/*
 ADMIN: VIEW ALL EMPLOYEES
 
 */
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const employees = await Employee.find().populate(
        "userId",
        "name email role"
      );

      res.json({
        message: "All employees fetched successfully",
        employees,
      });
    } catch (error) {
      console.error("Fetch employees error:", error);
      res.status(500).json({
        message: "Server error",
        error: error.message,
      });
    }
  }
);

/*
  EMPLOYEE: VIEW OWN PROFILE
 */
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const employee = await Employee.findOne({
      userId: req.user.id,
    }).populate("userId", "name email role");

    if (!employee) {
      return res.status(404).json({
        message: "Employee profile not found",
      });
    }

    res.json({
      message: "Employee profile fetched successfully",
      employee,
    });
  } catch (error) {
    console.error("Employee profile error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});


/**
 * ADMIN: UPDATE EMPLOYEE
 */
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const { department, designation, phone, address } = req.body;

      const employee = await Employee.findById(req.params.id);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      employee.department = department || employee.department;
      employee.designation = designation || employee.designation;
      employee.phone = phone || employee.phone;
      employee.address = address || employee.address;

      await employee.save();

      res.json({
        message: "Employee updated successfully",
        employee,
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
 * ADMIN: DELETE EMPLOYEE
 */
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      // delete linked user also
      await User.findByIdAndDelete(employee.userId);
      await employee.deleteOne();

      res.json({
        message: "Employee deleted successfully",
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
