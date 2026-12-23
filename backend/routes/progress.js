const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const { protect } = require('../middleware/auth');

// GET /api/progress - all course progress for current user
router.get('/', protect, async (req, res) => {
  try {
    const records = await Progress.find({ user: req.user._id }).populate(
      'course',
      'title category difficulty modules'
    );
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/progress/:courseId - progress for a specific course
router.get('/:courseId', protect, async (req, res) => {
  try {
    const record = await Progress.findOne({
      user: req.user._id,
      course: req.params.courseId,
    });
    if (!record) {
      return res.json({
        course: req.params.courseId,
        completedModules: [],
        lastModuleIndex: 0,
      });
    }
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/progress/:courseId - update module progress
router.put('/:courseId', protect, async (req, res) => {
  try {
    const { moduleIndex, completed } = req.body;

    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const totalModules = Array.isArray(course.modules) ? course.modules.length : 0;
    const idx = Number(moduleIndex);

    if (!Number.isInteger(idx) || idx < 0 || (totalModules > 0 && idx >= totalModules)) {
      return res.status(400).json({ error: 'Invalid moduleIndex' });
    }

    let record = await Progress.findOne({
      user: req.user._id,
      course: req.params.courseId,
    });

    if (!record) {
      record = new Progress({
        user: req.user._id,
        course: req.params.courseId,
        completedModules: [],
        lastModuleIndex: idx,
      });
    }

    record.lastModuleIndex = idx;
    if (completed !== false && !record.completedModules.includes(idx)) {
      record.completedModules.push(idx);
    }

    await record.save();
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
