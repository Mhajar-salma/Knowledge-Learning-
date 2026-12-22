/**
 * @file Back-office endpoints (admin role).
 * @module controllers/AdminController
 */

/** Back-office endpoints. */
class AdminController {
  /** @param {{adminService: object}} deps - Dependencies. */
  constructor({ adminService }) {
    this.admin = adminService;
  }

  listUsers = async (req, res) => { res.json({ users: await this.admin.listUsers() }); };

  listRoles = async (req, res) => { res.json({ roles: await this.admin.listRoles() }); };

  updateUser = async (req, res) => {
    res.json({ user: await this.admin.updateUser(req.user, req.params.id, req.body || {}) });
  };

  deleteUser = async (req, res) => {
    await this.admin.deleteUser(req.user, req.params.id);
    res.status(204).end();
  };

  createTheme = async (req, res) => { res.status(201).json({ theme: await this.admin.createTheme(req.user, req.body || {}) }); };

  updateTheme = async (req, res) => { res.json({ theme: await this.admin.updateTheme(req.user, req.params.id, req.body || {}) }); };

  deleteTheme = async (req, res) => { await this.admin.deleteTheme(req.params.id); res.status(204).end(); };

  createCourse = async (req, res) => { res.status(201).json({ course: await this.admin.createCourse(req.user, req.body || {}) }); };

  updateCourse = async (req, res) => { res.json({ course: await this.admin.updateCourse(req.user, req.params.id, req.body || {}) }); };

  deleteCourse = async (req, res) => { await this.admin.deleteCourse(req.params.id); res.status(204).end(); };

  listLessons = async (req, res) => { res.json({ lessons: await this.admin.listLessons() }); };

  createLesson = async (req, res) => { res.status(201).json({ lesson: await this.admin.createLesson(req.user, req.body || {}) }); };

  updateLesson = async (req, res) => { res.json({ lesson: await this.admin.updateLesson(req.user, req.params.id, req.body || {}) }); };

  deleteLesson = async (req, res) => { await this.admin.deleteLesson(req.params.id); res.status(204).end(); };

  listOrders = async (req, res) => { res.json({ orders: await this.admin.listOrders() }); };
}

module.exports = AdminController;
