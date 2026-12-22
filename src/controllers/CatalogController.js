/**
 * @file Catalogue endpoints.
 * @module controllers/CatalogController
 */

/** Catalogue endpoints. */
class CatalogController {
  /** @param {{catalogService: object}} deps - Dependencies. */
  constructor({ catalogService }) {
    this.catalog = catalogService;
  }

  /** GET /api/themes */
  listThemes = async (req, res) => {
    res.json({ themes: await this.catalog.listCatalog() });
  };

  /** GET /api/courses/:id */
  getCourse = async (req, res) => {
    res.json({ course: await this.catalog.getCourse(req.params.id, req.user) });
  };

  /** GET /api/lessons/:id (authenticated) */
  getLesson = async (req, res) => {
    res.json({ lesson: await this.catalog.getLesson(req.params.id, req.user) });
  };
}

module.exports = CatalogController;
