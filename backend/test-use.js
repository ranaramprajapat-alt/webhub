const express = require('express');
const app = express();
const router = express.Router();

router.use('/proxy/:sessionId', (req, res) => {
  res.json({ url: req.url, originalUrl: req.originalUrl, baseUrl: req.baseUrl });
});

app.use('/api', router);

app.listen(3010, () => {
  console.log('Server started on 3010');
});
