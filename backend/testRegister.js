const axios = require("axios");

axios.post("http://localhost:5000/register", {
  email: "teste@email.com",
  password: "123456"
}).then(res => {
  console.log(res.data);
});