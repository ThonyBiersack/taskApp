import mongoose from "mongoose";
import * as v from "../validation/validator.js";
import Task from "../database/taskSchema.js";
import { toTaskMermaidMindmap } from "../helper/taskMindmap.js";

const HANDLE_MESSAGES = Object.freeze({
    "account-created": "Your account has been created successfully. You can sign in now.",
    "password-updated": "Your password has been updated successfully. Please sign in again.",
    "unauthorized": "Please sign in to access this page.",
    "not-found": "The page you are looking for could not be found."
});

const dashboardController = async (req, res) => {
    try {
        const allTasks = await Task.find({ userId: req.user.userId }).sort({ deadline: 1 });

        const activeTasks = allTasks.filter(task => task.status === 'active');
        const doneTasks = allTasks.filter(task => task.status === 'done');

        return res.render('page/dashboard', {
            title: 'Dashboard',
            activeTasks: activeTasks.map((task) => ({
                ...task.toObject(),
                mindmapSource: toTaskMermaidMindmap(task)
            })),
            doneTasks,
            stats: {
                total: allTasks.length,
                completed: doneTasks.length,
                inProgress: activeTasks.length,
                overdue: 0
            }
        });
    } catch (error) {
        console.error('Dashboard error:', error.message);
        return res.status(500).render('page/handle', {
            title: 'Dashboard Error',
            status: 'error',
            httpStatus: 500,
            message: 'Could not load dashboard'
        });
    }
};

// Restrict /handle messages to an allowlist to prevent message spoofing / phishing
const handleController = (req, res) => {
    const status = ['success', 'error', 'not-found', 'unauthorized'].includes(req.query.status)
        ? req.query.status
        : 'error';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const message = Object.prototype.hasOwnProperty.call(HANDLE_MESSAGES, code)
        ? HANDLE_MESSAGES[code]
        : 'Something went wrong. Please try again.';

    const httpStatus =
        status === 'not-found' ? 404 :
        status === 'unauthorized' ? 401 :
        status === 'success' ? 200 : 400;

    return res.status(httpStatus).render('page/handle', {
        title: status === 'success' ? 'Success' : 'Request status',
        status,
        httpStatus,
        message
    });
};

const taskController = async (req, res) => {
    try {
        const newTask = v.Tasks.safeParse(req.body);

        if (!newTask.success) {
            return res.status(400).render('page/handle', {
                title: 'Task creation error',
                status: 'error',
                httpStatus: 400,
                message: v.formatValidationError(newTask.error)
            });
        }

        const { title, description, deadline } = newTask.data;

        await Task.create({
            title,
            description,
            deadline,
            userId: req.user.userId
        });

        return res.redirect(303, '/dashboard');
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Task creation error',
            status: 'error',
            httpStatus: 500,
            message: 'Could not create task. Please try again.'
        });
    }
};

const updateTaskController = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).render('page/handle', {
                title: 'Invalid task ID',
                status: 'error',
                httpStatus: 400,
                message: 'The provided task ID is invalid.'
            });
        }

        const updatedTask = v.Tasks.safeParse(req.body);

        if (!updatedTask.success) {
            return res.status(400).render('page/handle', {
                title: 'Task update error',
                status: 'error',
                httpStatus: 400,
                message: v.formatValidationError(updatedTask.error)
            });
        }

        const { title, description, deadline } = updatedTask.data;

        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            { $set: { title, description, deadline } },
            { runValidators: true, returnDocument: 'after' }
        );

        if (!task) {
            return res.status(404).render('page/handle', {
                title: 'Task not found',
                status: 'not-found',
                httpStatus: 404,
                message: 'That task could not be found.'
            });
        }

        return res.redirect(303, '/dashboard');
    } catch (error) {
        console.error('Task update error:', error.message);
        return res.status(500).render('page/handle', {
            title: 'Task update error',
            status: 'error',
            httpStatus: 500,
            message: 'Could not update task. Please try again.'
        });
    }
};

export { dashboardController, handleController, taskController, updateTaskController };
