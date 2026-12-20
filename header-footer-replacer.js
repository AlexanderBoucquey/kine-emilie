document.addEventListener("DOMContentLoaded", function() {

    fetch('header.html')
        .then(response => response.text())
        .then(data => {
            document.getElementById('header-placeholder').innerHTML = data;
            document.dispatchEvent(new Event('header-geladen'));
        });

    fetch('footer.html')
        .then(response => response.text())
        .then(data => {
            document.getElementById('footer-placeholder').innerHTML = data;
            document.getElementById('copyright-year').textContent = new Date().getFullYear();
        });

});