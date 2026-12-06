(function ($) {
    'use strict';
    $(document).on('click', '.mitkin-detail-image-select', function () {
        var target = document.getElementById(this.dataset.target);
        var frame = wp.media({title:'Фотография фирменной детали',library:{type:'image'},button:{text:'Выбрать фото'},multiple:false});
        frame.on('select', function () { target.value = frame.state().get('selection').first().id; $(target).trigger('change'); });
        frame.open();
    });
})(jQuery);
