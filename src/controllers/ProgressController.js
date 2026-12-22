/**
 * @file Learning progress endpoints.
 * @module controllers/ProgressController
 */

/** Progress endpoints. */
class ProgressController {
  /** @param {{progressService: object}} deps - Dependencies. */
  constructor({ progressService }) {
    this.progress = progressService;
  }

  /** POST /api/lessons/:id/validate */
  validateLesson = async (req, res) => {
    res.json(await this.progress.validateLesson(req.user, req.params.id));
  };

  /** GET /api/me/certifications */
  certifications = async (req, res) => {
    res.json(await this.progress.getCertifications(req.user));
  };

  /** GET /api/me/learning */
  myLearning = async (req, res) => {
    res.json({ courses: await this.progress.getMyLearning(req.user) });
  };
}

module.exports = ProgressController;
