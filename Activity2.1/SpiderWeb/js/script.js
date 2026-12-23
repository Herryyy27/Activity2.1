// Bulb images (SVG files in this folder)
var bulbOn = "../../../assets/images/bulbs/bulb-on.svg";
var bulbOff = "../../../assets/images/bulbs/bulb-off.svg";

// Start with the light off
  document.getElementById('myImage').src = bulbOff;
  
  document.querySelectorAll('button').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var src = document.getElementById('myImage').getAttribute('src');
    document.body.classList.toggle('lit', src === bulbOn);
  });
});