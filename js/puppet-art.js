/* 小证的骨架。各部件共用原画坐标，关节只做刚体运动。
   用一张图作纹理。遮挡处的发丝、挥手的手掌、眼睑和口型直接用曲线绘制。 */
(function () {
  const A = window.A;

  // 轮廓以 1254 × 1254 原画中的位置为准。接缝藏在刘海、袖口和裙摆后。
  const fluke = 'M713 1062 Q745 1070 767 1048 Q785 1051 816 1036 L861 1003 L869 991 L886 987 Q987 1005 1006 921 C939 901 903 859 922 789 Q931 760 952 778 C976 796 1019 790 1035 822 Q1052 784 1092 761 L1104 708 H1190 V1164 H726 L709 1102Z';
  const head = 'M205 0 H1005 V449 L938 464 L903 465 Q884 472 857 460 Q843 458 830 448 C826 503 779 535 722 524 L734 528 C695 569 543 584 496 539 L490 530 Q504 529 510 521 C473 542 406 521 402 487 Q391 478 372 453 Q359 473 340 471 Q310 492 285 477 L217 478 L202 450Z';
  const hairTip = 'M400 0 H646 V75 Q628 119 585 134 Q612 94 578 65 L411 142Z';
  const skirt = 'M460 1052 Q483 1054 495 1058 Q490 1071 523 1074 Q544 1077 546 1066 Q580 1081 615 1077 L660 1069 Q689 1079 711 1055';
  const sleeve = 'M370 604 Q331 602 336 629 Q323 651 365 660 Q371 674 369 685 Q364 704 384 724 L413 755 Q440 774 478 747 L476 693 Q454 668 466 657 Q463 631 437 628 Q444 569 397 592Z';
  const finger = 'M375 629 Q373 616 357 601 Q333 572 358 550 L379 536 L365 500 Q365 481 382 493 Q394 500 410 550 Q432 568 411 599 Q392 607 375 629Z';
  const torso = `M0 487 L326 486 L404 465 Q442 558 583 565 L655 561 Q748 548 780 480 L883 469 L1079 620 L1079 743 L1036 818 Q1022 800 989 794 L944 770 C910 745 886 889 985 917 Q941 953 883 985 L864 987 L798 1041 L739 1061 L711 1054 L708 1051 L463 1048 L460 1098 H0Z`;
  const leftEye = 'M479 467 Q485 424 525 424 Q564 426 566 464 C567 496 539 500 514 497 Q488 495 479 467Z';
  const rightEye = 'M663 457 C657 411 698 392 730 415 Q747 425 750 449 Q741 482 699 482 Q666 481 663 457Z';

  function clip(name, path) {
    return `<clipPath id="xz-${name}"><path d="${path}" clip-rule="evenodd"/></clipPath>`;
  }
  function piece(name) {
    return `<use href="#xz-paint" clip-path="url(#xz-${name})"/>`;
  }

  // 在眼白里移动虹膜，保留高光，避免移动整只眼睛。
  function iris(eye, x, y) {
    return `<g clip-path="url(#xz-${eye})">
      <path fill="url(#xz-white)" d="${eye === 'left' ? leftEye : rightEye}"/>
      <g data-joint="${eye}" transform="translate(${x} ${y})">
        <ellipse rx="35" ry="42" fill="url(#xz-blue)" stroke="#161739" stroke-width="3"/>
        <path d="M-33 5 Q0 -14 33 3 Q24 37 4 41 Q-20 42 -33 5" fill="#4296ff" opacity=".52"/>
        <ellipse cx="5" cy="26" rx="21" ry="17" fill="#96dcff" opacity=".85"/>
        <ellipse rx="9" ry="13" fill="#15438f" stroke="#0e255d" stroke-width="2"/>
        <circle cx="-11" cy="-22" r="9" fill="white"/><circle cx="4" cy="-24" r="3.5" fill="white"/>
        <ellipse cx="21" cy="20" rx="6" ry="3.5" fill="white"/>
      </g></g>`;
  }

  A.puppetArt = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1254 1254"
      width="100%" height="100%" aria-hidden="true" focusable="false" overflow="visible">
    <defs>
      <image id="xz-paint" width="1254" height="1254" href="assets/xiaozheng.png"/>
      ${clip('head',head)}
      ${clip('tip',hairTip)}
      ${clip('root','M0 0H1254V1254H0Z '+hairTip)}
      ${clip('body',torso)}
      ${clip('cutout','M0 0H1254V1254H0Z M359 481Q379 472 395 499L428 549L441 624L470 647L478 693L478 750L440 764Q413 767 393 740L354 686L318 649L343 549Z')}
      ${clip('skirt',skirt+' L725 1047 L725 993 H451Z')}
      ${clip('legs','M470 1063 L555 1080 L571 1092 V1254 H434 V1141 L457 1100 L474 1092Z M622 1080 L707 1062 L707 1091 L716 1104 L720 1138 L734 1146 V1254 H595 V1137 L611 1091Z')}
      ${clip('fluke',fluke)}
      ${clip('sleeve',sleeve)}
      ${clip('point',finger)}
      ${clip('left',leftEye)}
      ${clip('right',rightEye)}
      <linearGradient id="xz-blue" x2="0" y2="1">
        <stop stop-color="#131b4c"/><stop offset=".42" stop-color="#1b3d92"/>
        <stop offset=".8" stop-color="#4194f3"/><stop offset="1" stop-color="#b1e3ff"/>
      </linearGradient>
      <linearGradient id="xz-white" x2="0" y2="1">
        <stop stop-color="#dccfdf"/><stop offset=".55" stop-color="#fff"/>
      </linearGradient>
      <linearGradient id="xz-hair" x2=".6" y2="1">
        <stop stop-color="#23336b"/><stop offset=".65" stop-color="#274795"/><stop offset="1" stop-color="#427cd7"/>
      </linearGradient>
      <linearGradient id="xz-palm" x2=".45" y2="1">
        <stop stop-color="#fff6ee"/><stop offset=".67" stop-color="#ffe6d9"/><stop offset="1" stop-color="#f5aa99"/>
      </linearGradient>
      <radialGradient id="xz-skin">
        <stop stop-color="#fff0e6"/><stop offset=".8" stop-color="#fce6de"/><stop offset="1" stop-color="#ffdfd7" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="xz-shade">
        <stop stop-color="#3c438a" stop-opacity=".24"/><stop offset="1" stop-color="#617699" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <ellipse data-joint="shadow" cx="595" cy="1231" rx="292" ry="33" fill="url(#xz-shade)"/>
    <g data-joint="jump">
      <g data-joint="tail">
        <path d="M731 971 C823 977 908 1023 981 959 Q936 1049 817 1077 L729 1087Z" fill="#314ea0"/>
        ${piece('fluke')}
      </g>
      <path d="M468 1022 H565 L550 1094 H474Z M615 1022 H716 L705 1095 H627Z" fill="#f9c6b6"/>
      ${piece('legs')}
      <g data-joint="body">
        <path d="M310 512 Q354 448 362 387 L839 388 Q864 469 888 505 L895 581 L835 817 L936 890 Q918 958 870 975 L715 912 L352 776 L304 602Z" fill="url(#xz-hair)"/>
        <path d="M302 649 Q349 574 326 504 Q380 435 381 383 Q377 496 359 551 Q443 498 435 456 Q424 588 359 627 Q380 597 390 558 M398 633 Q351 730 381 777 Q306 715 398 633" fill="url(#xz-hair)" stroke="#192e69" stroke-width="3"/>
        <path d="M901 720 C947 761 991 756 1008 801 Q986 777 954 795 C921 825 912 886 960 900 Q942 908 936 897 C962 935 935 969 899 965 C916 951 922 932 886 909Z" fill="#4f8be1" stroke="#1e386d" stroke-width="4"/>
        <path d="M908 801 Q932 771 970 786 Q931 809 934 848 Q921 826 933 805Z M899 945 Q915 940 916 929 Q927 947 904 957Z" fill="#89ceff"/>
        <path d="M550 606 Q492 583 450 682 Q426 707 397 686 Q380 734 430 759 Q480 763 540 709Z" fill="#22234c" stroke="#110e34" stroke-width="5"/>
        <g clip-path="url(#xz-cutout)">${piece('body')}</g>
        ${piece('skirt')}
        <path d="M586 540 H657 L655 571 L617 585 L588 569Z" fill="#fac1ad"/>
        <g data-joint="head">
          <g clip-path="url(#xz-root)">${piece('head')}</g>
          <g data-joint="tip">${piece('tip')}</g>
          ${iris('left',531,462)}
          ${iris('right',697,444)}
          <g data-joint="lids" opacity="0">
            <path d="M448 461 L466 452 L474 406 Q506 390 534 403 L551 420 L574 445 L572 488 L550 499 L506 501 Q474 496 463 471Z
              M652 430 Q674 378 724 381 L752 404 L776 425 L763 444 Q763 485 680 484 Q651 480 652 430Z" fill="#fee6db"/>
            <path d="M465 458 Q516 412 558 460 M667 450 Q707 392 752 435" stroke="#3a1a28" stroke-width="11" stroke-linecap="round" fill="none"/>
            <path d="M491 446 Q469 456 457 440 Q461 459 476 461Z M731 424 Q746 434 759 413 Q756 433 745 435Z" fill="#371c28"/>
          </g>
          <g data-joint="mouth">
            <ellipse cx="623" cy="519" rx="61" ry="44" fill="url(#xz-skin)"/>
            <path data-joint="smile" d="M594 506 Q620 540 651 501" stroke="#973734" stroke-width="5" stroke-linecap="round" fill="none"/>
          </g>
        </g>
        <g data-joint="arm">
          <g data-joint="wrist">
            <g data-joint="finger">${piece('point')}</g>
            <g data-joint="palm" opacity="0" stroke-linecap="round" stroke-linejoin="round">
              <path d="M375 632 L366 609 Q334 595 323 565 L302 538 C294 525 307 516 317 525 L341 550 L318 506 C312 491 330 486 336 497 L359 535 L348 484 C346 470 365 469 369 482 L383 531 L384 492 C386 475 404 479 404 494 L405 552 L422 533 C436 520 448 535 438 550 Q427 566 423 582 Q420 594 410 603 L410 620Z"
                fill="url(#xz-palm)" stroke="#361927" stroke-width="5"/>
              <path d="M403 553 Q378 565 379 583 M345 566 Q350 574 364 575" fill="none" stroke="#ec9a85" stroke-width="4"/>
            </g>
          </g>
          ${piece('sleeve')}
        </g>
      </g>
    </g>
  </svg>`;
})();
