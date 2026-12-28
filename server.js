const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();

app.use(bodyParser.urlencoded({ extended: true }));

// 提供網站檔案
app.use(express.static(__dirname));

// 首頁
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 接收表單資料
app.post('/submit', (req, res) => {
    console.log(req.body);

    res.type('text/plain').send(
        `已收到！施工項目=${req.body.item}，人數=${req.body.people}`
    );
});

// 允許區域網路內的裝置連線
app.listen(3000, '0.0.0.0', () => {
    console.log('監造管理平台已啟動');
    console.log('電腦網址：http://localhost:3000');
    console.log('手機網址：http://電腦IP位址:3000');
});