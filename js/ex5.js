
/* =========================================
   MY PIXEL WINAMP PLAYLIST
   Winamp 2.95 × Pixel Music Station
========================================= */

$(document).ready(function () {

    /* =====================================
       01. LOAD EXTERNAL HTML
    ===================================== */

    var $mainNav = $("#mainNav");
    var $menu = $(".menu");

    // Footer 只載入一次
    $("footer").load("footer.html");


    /* =====================================
       02. MOBILE MENU & RESPONSIVE NAV
    ===================================== */

    function updateNavigation() {

        // 中斷正在執行的選單動畫
        $mainNav.stop(true, true);

        if (window.innerWidth > 768) {

            // 電腦版：恢復水平導覽列
            $mainNav
                .removeClass("mobile-open")
                .removeAttr("style");

            $menu.attr("aria-expanded", "false");

        } else {

            // 手機版：預設收合
            $mainNav
                .removeClass("mobile-open")
                .css("display", "none");

            $menu.attr("aria-expanded", "false");
        }
    }


    // 載入 NAV，只載入一次
    $mainNav.load("nav.html", function () {

        updateNavigation();

        // NAV 錨點跳轉
        $mainNav.on("click", 'a[href^="#"]', function (event) {

            var target = $(this).attr("href");
            var $targetElement = $(target);

            if ($targetElement.length) {

                event.preventDefault();

                $("html, body").stop().animate({
                    scrollTop: $targetElement.offset().top - 90
                }, 500);

                // 手機版點擊連結後收合
                if (window.innerWidth <= 768) {

                    $mainNav
                        .stop(true, true)
                        .slideUp(200, function () {
                            $(this).css("display", "none");
                        });

                    $menu.attr("aria-expanded", "false");
                }
            }
        });
    });


    // 手機選單按鈕
    $menu.on("click", function () {

        if (window.innerWidth > 768) {
            return;
        }

        var isExpanded =
            $(this).attr("aria-expanded") === "true";

        $(this).attr(
            "aria-expanded",
            String(!isExpanded)
        );

        if (isExpanded) {

            // 收合選單
            $mainNav
                .stop(true, true)
                .slideUp(200, function () {
                    $(this).css("display", "none");
                });

        } else {

            // 展開選單
            $mainNav
                .stop(true, true)
                .slideDown(200, function () {
                    $(this).css("display", "flex");
                });
        }
    });


    // 視窗尺寸改變時重新整理 NAV
    $(window).on("resize", updateNavigation);

    // 初始執行
    updateNavigation();


    /* =====================================
       03. PLAYLIST VARIABLES
    ===================================== */

    var playlistContainer = $("#playlistGrid");
    var currentCategory = "all";
    var currentRequest = null;

    // 只在第一次載入全部歌單時自動播放
    var hasAutoStarted = false;


    /* =====================================
       04. LED MARQUEE UPDATE
    ===================================== */

    function setMarquee(text) {

        var marquee = $("#winamp-marquee");

        // 建立新的跑馬燈文字
        var span = $("<span>").text(text);

        // 替換舊文字並重新啟動動畫
        marquee.empty().append(span);
    }


    /* =====================================
       05. YOUTUBE PLAYER
    ===================================== */

    function playSong(ytId, songTitle, card, autoplay) {

        if (!ytId) {

            setMarquee(
                "⚠ 此歌曲尚未設定 YouTube 影片 ID"
            );

            return;
        }

        if (!/^[a-zA-Z0-9_-]{11}$/.test(String(ytId))) {

            setMarquee(
                "⚠ YouTube 影片 ID 格式錯誤"
            );

            return;
        }

        // 更新播放中的歌曲卡片
        $(".card").removeClass("playing");

        if (card && card.length) {
            card.addClass("playing");
        }

        // 自動播放時先靜音
        var embedURL =
            "https://www.youtube-nocookie.com/embed/" +
            encodeURIComponent(ytId) +
            "?autoplay=1" +
            "&mute=" + (autoplay ? "1" : "0") +
            "&playsinline=1" +
            "&rel=0";

        $("#ytPlayer").attr("src", embedURL);

        // 更新 LED 跑馬燈
        setMarquee(
            autoplay
                ? "♪ AUTOPLAY (MUTED) : " +
                  songTitle +
                  " - 點擊播放器開啟聲音"
                : "♪ NOW PLAYING : " + songTitle
        );
    }


    /* =====================================
       06. LOAD JSON PLAYLIST
    ===================================== */

    function getcon(filename, type) {

        currentCategory = type;

        // 中止之前尚未完成的請求
        if (currentRequest) {
            currentRequest.abort();
        }

        playlistContainer.empty();

        playlistContainer.append(
            $("<div>")
                .addClass("loading")
                .text("▶ LOADING PLAYLIST...")
        );

        var request = $.ajax({

            url: filename,
            type: "GET",
            dataType: "json",
            cache: true,

            success: function (data) {

                playlistContainer.empty();

                if (!Array.isArray(data)) {

                    playlistContainer.append(
                        $("<div>")
                            .addClass("empty")
                            .text("PLAYLIST DATA FORMAT ERROR.")
                    );

                    return;
                }

                var songCount = 0;

                $.each(data, function (index, song) {

                    // 分類篩選
                    if (
                        type !== "all" &&
                        song.type !== type
                    ) {
                        return;
                    }

                    songCount++;

                    // Song Card
                    var card = $("<div>")
                        .addClass("card")
                        .attr("data-yt", song.youtubeId || "")
                        .attr(
                            "data-title",
                            (song.title || "Unknown") +
                            " - " +
                            (song.artist || "Unknown")
                        )
                        .attr("role", "button")
                        .attr("tabindex", "0")
                        .attr(
                            "aria-label",
                            "播放歌曲：" + (song.title || "Unknown")
                        );

                    // Song Image
                    var imgBox = $("<div>")
                        .addClass("imgbox");

                    var img = $("<img>")
                        .attr(
                            "src",
                            song.image || "images/LOGO.png"
                        )
                        .attr(
                            "alt",
                            (song.title || "Song") + " 像素插畫"
                        )
                        .attr("loading", "lazy");

                    img.on("error", function () {

                        $(this)
                            .off("error")
                            .attr("src", "images/LOGO.png");
                    });

                    imgBox.append(img);

                    // Song Title
                    var title = $("<h3>")
                        .text(
                            "▶ " + (song.title || "Unknown Song")
                        );

                    // Song Artist
                    var artist = $("<span>")
                        .text(
                            (song.artist || "Unknown Artist") +
                            " (" +
                            (song.year || "N/A") +
                            ")"
                        );

                    // Song Story
                    var story = $("<span>")
                        .addClass("song-story")
                        .text(
                            song.story ||
                            "A song with a special memory."
                        );

                    card.append(imgBox);
                    card.append(title);
                    card.append(artist);
                    card.append(story);

                    playlistContainer.append(card);
                });


                /* Empty State */

                if (songCount === 0) {

                    playlistContainer.append(
                        $("<div>")
                            .addClass("empty")
                            .text("NO SONGS FOUND IN THIS CATEGORY.")
                    );

                    return;
                }


                /* =====================================
                   首次進入網站：自動播放第一首歌
                ===================================== */

                if (
                    type === "all" &&
                    !hasAutoStarted
                ) {

                    var firstCard =
                        playlistContainer.find(".card").first();

                    if (firstCard.length) {

                        hasAutoStarted = true;

                        playSong(
                            firstCard.attr("data-yt"),
                            firstCard.attr("data-title"),
                            firstCard,
                            true
                        );
                    }
                }
            },


            /* AJAX ERROR */

            error: function (xhr, status) {

                if (status === "abort") {
                    return;
                }

                playlistContainer.empty();

                playlistContainer.append(
                    $("<div>")
                        .addClass("empty")
                        .text(
                            "ERROR LOADING PLAYLIST. PLEASE TRY AGAIN."
                        )
                );

                console.error(
                    "Playlist loading error:",
                    status,
                    xhr.status
                );
            },


            /* AJAX COMPLETE */

            complete: function () {

                if (currentRequest === request) {
                    currentRequest = null;
                }
            }

        });

        currentRequest = request;
    }


    /* =====================================
       07. CATEGORY SWITCHING
    ===================================== */

    $(".list").on("click", function () {

        var category = $(this).data("file");

        $(".list")
            .removeClass("active ch_bg")
            .attr("aria-pressed", "false");

        $(this)
            .addClass("active ch_bg")
            .attr("aria-pressed", "true");

        getcon("js/list.json", category);
    });


    // Initial Playlist
    $(".list").first().trigger("click");


    /* =====================================
   08. CLICK SONG CARD
===================================== */

$(document).on("click", ".card", function () {

    var ytId = $(this).attr("data-yt");
    var songTitle = $(this).attr("data-title");

    // 播放歌曲
    playSong(
        ytId,
        songTitle,
        $(this),
        false
    );

    // 自動平滑回到播放器
    document.getElementById("winampPlayer").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});

    /* =====================================
       09. KEYBOARD SUPPORT
    ===================================== */

    $(document).on("keydown", ".card", function (event) {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();

            $(this).trigger("click");
        }
    });


    /* =====================================
       10. INITIAL STATUS
    ===================================== */

    console.log(
        "%c MY PIXEL WINAMP PLAYLIST ",
        "background:#000080;color:#00ff00;font-size:16px;font-weight:bold;padding:8px;"
    );

    console.log(
        "WINAMP 2.95 - PIXEL MUSIC STATION READY."
    );

});
