// JavaScript Document
$(document).ready(function(){

	// load
	$("nav").load("nav.html");
	$("footer").load("footer.html");

	// menu
	$(".menu").click(function(){ 
		$("nav").slideToggle();
	});

	// menu rwd
	$(window).on('load resize',function(){
		var a_w = document.body.clientWidth;
		if(a_w >= 768) $("nav").show(); else $("nav").hide();
	});

	// click event (切換歌單分類，頂部音樂不會中斷)
	$(".list").click(function(){
		$(this).addClass("ch_bg").siblings().removeClass("ch_bg");
		getcon('js/list.json', $(this).data("file"));

		var _index = $(this).index();
		$(".content").stop(true, true).hide().eq(_index).fadeIn(600); 
	});

	// JSON 讀取與渲染歌單卡片
	function getcon(filename, type) {
		$.getJSON(filename, function(data){
			$(".content").empty();
			
			$.each(data, function(index, en){
				if(type == "all" || en.type == type){
					var html = '<!--card-->';
					html += '<div class="card" data-yt="'+en.youtubeId+'" data-title="'+en.title+' - '+en.artist+'">';
					html += '<div class="imgbox">';
					// 若小畫家圖片尚未上傳，自動隱藏破圖圖示並保留復古底色
					html += '<img src="'+en.image+'" alt="'+en.title+'" onerror="this.style.display=\'none\'">';
					html += '</div>';
					html += '<h3>▶ '+en.title+'</h3>';
					html += '<span>'+en.artist+' ('+en.year+')</span>';
					html += '<span class="song-story">'+en.story+'</span>';
					html += '</div>';

					$(".content").append(html);
				}
			});
		});
		return false;
	}

	// 點擊歌單卡片 -> 連動頂部 YouTube 播放器與跑馬燈
	$(document).on("click", ".card", function(){
		var ytId = $(this).data("yt");
		var songTitle = $(this).data("title");

		$(".card").removeClass("playing");
		$(this).addClass("playing");

		// 修正後的標準 YouTube 嵌入網址
		$("#ytPlayer").attr("src", "https://youtube.com" + ytId + "?autoplay=1");
		$("#winamp-marquee").text("♪ 正在播放：" + songTitle);
	});

	// first button
	$(".list").eq(0).addClass("ch_bg");
	$(".list").eq(0).click();

	// ===== Winamp Canvas 視覺動畫邏輯 =====
	var currentVisMode = "bars";
	var canvas = document.getElementById("winampCanvas");
	if (canvas) {
		var ctx = canvas.getContext("2d");

		$(".vis-btn").click(function(){
			$(".vis-btn").removeClass("active");
			$(this).addClass("active");
			currentVisMode = $(this).data("mode");
		});

		function renderVisualizer() {
			ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
			ctx.fillRect(0, 0, canvas.width, canvas.height);

			if (currentVisMode === "bars") {
				var barCount = 32;
				var barWidth = canvas.width / barCount;
				for (var i = 0; i < barCount; i++) {
					var h = Math.random() * (canvas.height - 15) + 5;
					ctx.fillStyle = h > 85 ? "#ff3333" : (h > 55 ? "#ffff00" : "#00ff00");
					ctx.fillRect(i * barWidth + 2, canvas.height - h, barWidth - 4, h);
				}
			} else if (currentVisMode === "wave") {
				ctx.strokeStyle = "#00ffff";
				ctx.lineWidth = 2;
				ctx.beginPath();
				for (var x = 0; x < canvas.width; x += 8) {
					var y = (canvas.height / 2) + Math.sin(x * 0.04 + Date.now() * 0.01) * (Math.random() * 35);
					if (x === 0) ctx.moveTo(x, y);
					else ctx.lineTo(x, y);
				}
				ctx.stroke();
			} else if (currentVisMode === "stars") {
				ctx.fillStyle = "#ffffff";
				for (var s = 0; s < 20; s++) {
					var sx = Math.random() * canvas.width;
					var sy = Math.random() * canvas.height;
					var size = Math.random() > 0.7 ? 4 : 2;
					ctx.fillRect(sx, sy, size, size);
				}
			}

			setTimeout(function(){
				requestAnimationFrame(renderVisualizer);
			}, 75);
		}

		renderVisualizer();
	}
});
