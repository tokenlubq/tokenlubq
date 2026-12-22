;(function(){
  const E=Openlot()
  let refresh
  const io=localDesk(E,HOST_MODE,()=>refresh?.())
  refresh=OpenlotApp(document.getElementById('ol'),E,io,suite)
})()
