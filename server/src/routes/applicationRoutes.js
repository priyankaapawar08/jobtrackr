const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.use(protect);

router.get('/stats', ctrl.stats); // must be declared before '/:id'
router.get('/', validate(schemas.listQuery, 'query'), ctrl.list);
router.post('/', validate(schemas.createApplication), ctrl.create);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(ctrl.getOne)
  .patch(validate(schemas.updateApplication), ctrl.update)
  .delete(ctrl.remove);

module.exports = router;
