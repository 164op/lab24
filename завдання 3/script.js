$('h3 + div').each(function() {
  var div = $(this);
  var h3 = div.prev('h3');
  h3.before(div);
});