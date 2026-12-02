import type { PortfolioData } from '../types.ts';

export const DEFAULT_SEED: PortfolioData = ({
  "director": {
    "name": "남궁건",
    "nameEn": "NamGung Geon",
    "title": "Film Director & Visual Artist",
    "phone": "010-8284-6424",
    "email": "southkeyn99@naver.com",
    "instagram": "https://www.instagram.com/n_geon",
    "youtube": "https://www.youtube.com/@소질소",
    "adPortfolio": "https://www.youtube.com/@남궁건-광고-포폴/shorts",
    "bio": "남궁건은 영화를 만든다.\n\n다수의 단편영화와 AI 기반 영화 작업을 연출·각본하며, 저예산 제작 방식과 새로운 기술을 적극적으로 실험해 왔다. 첫 장편 영화 <그린비치>는 ‘백일 안에 백만 원으로 백 분짜리 장편영화 찍기’ 프로젝트인 프로젝트 백백백을 통해 완성되었으며, 한국영상자료원에서 상영되었다.\n\n단편 영화 <아부지>는 명필름 단편스쿨 수료작으로 제3회 UFO 영화제에 초청되었고, 제4회 경기도예술영화제에서 대상을 수상했다. <도애의 시간>은 경기갭이어프로그램 지원작으로 제작되어 목포국도1호선독립영화제 도움닫기 작품상을 비롯해 다수 영화제에 초청·입상했다. AI 단편 <마지막 명령>은 AI 영화제와 금천패션영화제에서 상영 및 수상되며 기술 기반 서사의 가능성을 확장했다.\n\n연출뿐 아니라 촬영감독으로도 활동하며 <복채>, <노이즈캔슬링> 등 여러 단편이 국내외 영화제에서 상영·수상되었다. 또한 프로듀서, 조감독으로 다양한 독립영화와 영화제 프로젝트에 참여했고, 광고·브랜드 콘텐츠 프로듀서로서 기획, 촬영, 편집 전반을 수행해 왔다.\n\n영화와 영상 전반을 가로지르며, 기획된 작업과 즉흥적인 실험을 오가며 이미지를 만들어 나가고 있다.",
    "profileImageUrl": "https://drive.google.com/file/d/1KC4WwDiTCI61k7ePdIj6iRoF4eDmQAWY/view?usp=share_link"
  },
  "hero": {
    "backgroundImageUrl": "/images/the_last_letter_7.jpg",
    "backgroundFallbackUrl": "https://drive.google.com/file/d/1SZ5dJVlaoT9ORM5ejdyHc3F9_8ZfBdD8/view?usp=sharing",
    "subtitle": "Visual Storyteller",
    "primaryButtonText": "Film Portfolio",
    "primaryButtonLink": "/directing",
    "secondaryButtonText": "Commercial Portfolio",
    "secondaryButtonLink": "/commercial",
    "scrollText": "Scroll"
  },
  "homeSections": {
    "selectedWorksEyebrow": "Selected Works",
    "selectedWorksTitle": "Directing",
    "selectedWorksMoreText": "더보기",
    "selectedWorksButtonText": "View More",
    "selectedWorksButtonLink": "/directing",
    "aboutBadgeText": "DIRECTOR",
    "aboutEyebrow": "Director's Profile",
    "contactLabel": "Direct Contact",
    "socialLabel": "Social Media",
    "cvTitle": "CURRICULUM VITAE",
    "cvSubtitle": "FILMOGRAPHY & PROFESSIONAL EXPERIENCE",
    "cvCategoryTitles": {
      "Directing": "Directing",
      "Commercial": "Commercial Works",
      "Cinematography": "Cinematography",
      "AD & Producing": "AD & Producing",
      "AI Film": "AI Film"
    },
    "cvFooterQuote": "Continuing the visual journey",
    "adPortfolioLabel": "Advertising Portfolio",
    "personalChannelLabel": "Personal Channel"
  },
  "footer": {
    "brandTitle": "NamGung Geon",
    "description": "독립 영화에서 AI 단편, 상업 광고까지.\n경계를 허무는 시각적 서사를 통해 새로운 가치를 창출합니다.",
    "contactHeading": "Contact",
    "locationText": "Based in Seoul, Korea",
    "portfoliosHeading": "Portfolios",
    "adPortfolioLabel": "Advertising Portfolio",
    "personalChannelLabel": "Personal Channel (@소질소)",
    "archiveLinkLabel": "Film Archives",
    "archiveLinkPath": "/directing",
    "copyrightText": "© 2026 NamGung Geon. All Rights Reserved.",
    "tagline": "Designed with Cinematic Integrity"
  },
  "siteSettings": {
    "siteTitle": "남궁건 감독 포트폴리오 | Film Director & Visual Artist",
    "siteDescription": "영화감독 남궁건의 필모그래피와 작품 세계를 소개하는 공식 시네마틱 포트폴리오 웹사이트입니다.",
    "brandLogoText": "GEON's FLIM"
  },
  "navItems": [
    {
      "id": "nav-home",
      "name": "Home",
      "path": "/",
      "order": 0,
      "visible": true
    },
    {
      "id": "nav-directing",
      "name": "Directing",
      "path": "/directing",
      "category": "Directing",
      "order": 1,
      "visible": true
    },
    {
      "id": "nav-aifilm",
      "name": "AI Film",
      "path": "/aifilm",
      "category": "AI Film",
      "order": 2,
      "visible": true
    },
    {
      "id": "nav-cinematography",
      "name": "Cinematography",
      "path": "/cinematography",
      "category": "Cinematography",
      "order": 3,
      "visible": true
    },
    {
      "id": "nav-commercial",
      "name": "Commercial",
      "path": "/commercial",
      "category": "Commercial",
      "order": 4,
      "visible": true
    },
    {
      "id": "nav-producing",
      "name": "AD & Producing",
      "path": "/producing",
      "category": "AD & Producing",
      "order": 5,
      "visible": true
    }
  ],
  "projects": [
    {
      "id": "d12",
      "category": "Directing",
      "title": "유서 파이널 최종",
      "titleEn": "The Last Letter : final final",
      "year": "2026",
      "role": "Director / Writer",
      "genre": "Black Comedy",
      "runtime": "12min 51sec",
      "videoUrl": "/assets/aistudio/_______________________________8ad25534.mp4",
      "videoPosterUrl": "/assets/aistudio/____________________________2aeb1463.jpg",
      "posterUrl": "https://drive.google.com/file/d/1AyMsoQZoAKnIG3zZIWEY4vngCHZoczkx/view?usp=sharing",
      "synopsis": "자살을 결심한 작가, 죽기 전 마지막으로 유서를 쓰려는데 첫 문장부터 마음에 들지 않는다. 고치고 또 고치고... 끝없이 유서를 퇴고하게 되는데...",
      "awardsList": [
        {
          "text": "제 16회 충무로단편독립영화제 편집상",
          "link": "https://m.cafe.daum.net/CYSFF/AOBf/546",
          "isFestival": true,
          "isAward": true
        },
        {
          "text": "제 6회 머내마을영화제 청년 감독 부문",
          "link": "https://www.instagram.com/p/DcBfLjVHaoq/?img_index=1",
          "isFestival": true
        },
        {
          "text": "제15회 프랑크푸르트 한국영화제(독일)",
          "link": "https://www.instagram.com/p/Ddyc8jWCD2y/?img_index=2",
          "isFestival": true
        },
        {
          "text": "배우의 감독 프로젝트 시즌 2 제작지원작",
          "link": "https://www.instagram.com/p/DONatMpEab5/?img_index=1"
        },
        {
          "text": "샌딩유 우주비행 배급지원선정작",
          "link": "https://www.instagram.com/p/DYjpIBniYA-/?img_index=4"
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1-8XJgZIOnQHsky-5TAwRghaRC6bp4mRt/view?usp=sharing",
        "https://drive.google.com/file/d/1bc2QJrM3s8F4G9SuyHiMJu9zHM3OkkxH/view?usp=sharing",
        "https://drive.google.com/file/d/1Z58p0X_HMefcH7tmHt4m7wj_vaoyFl8G/view?usp=sharing",
        "https://drive.google.com/file/d/1TKvhuBTlB5JVt7Z3MlxAknzzh2d1B7qC/view?usp=sharing",
        "https://drive.google.com/file/d/1AtYprumnbUSYYqYeMUS1aKImKiSB2qIH/view?usp=sharing",
        "https://drive.google.com/file/d/1uX-u4o7GpDQbt30xRu9hj-QQfeGPudFG/view?usp=sharing",
        "https://drive.google.com/file/d/1SZ5dJVlaoT9ORM5ejdyHc3F9_8ZfBdD8/view?usp=sharing",
        "https://drive.google.com/file/d/1PlNH3v6loKxAWNHQpSXo1We5EC5zcFFZ/view?usp=sharing",
        "https://drive.google.com/file/d/1mTRN2aOWQ4AJYdVWCHGIKRJS_lLVUfEs/view?usp=sharing",
        "https://drive.google.com/file/d/1F1dORWj-y3VORd1pwE1ELxlaW8RemG2Y/view?usp=sharing",
        "https://drive.google.com/file/d/12AU8hl-H7XzXZV9WWQCmjOe84jsfScCg/view?usp=sharing",
        "https://drive.google.com/file/d/14agxTHGnd__W4qJe2bjm2S4X0s1FKVKm/view?usp=sharing",
        "https://drive.google.com/file/d/1YEHDe1cL1pDG4jghbvo_dSl7gZUoiJ_u/view?usp=sharing",
        "https://drive.google.com/file/d/1Fv9l5fvCRK16hYwApIM9bRYsB9YTXz-R/view?usp=sharing",
        "https://drive.google.com/file/d/1VBihTkPyUCtZHFjxIq0SU3FObiCzBTuu/view?usp=sharing",
        "https://drive.google.com/file/d/1XbK1ekg7BnAcuOPUE1rMXooabrgEZID9/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "남자",
                "names": "이종환"
              }
            ],
            [
              {
                "role": "배달원",
                "names": "설주하"
              },
              {
                "role": "엄마",
                "names": "박주예"
              }
            ],
            [
              {
                "role": "관객들",
                "names": "남궁건, 이시영, 박예나, 박민영, 한도협, 진성준, 김나연, 고건호, 서준규, 박소윤, 김주환"
              }
            ]
          ]
        },
        {
          "title": "만든사람들",
          "groups": [
            [
              {
                "role": "제작",
                "names": "614 프로젝트"
              }
            ],
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              },
              {
                "role": "조감독",
                "names": "이시영"
              },
              {
                "role": "스크립터",
                "names": "설주하"
              }
            ],
            [
              {
                "role": "프로듀서",
                "names": "한도협"
              },
              {
                "role": "제작부",
                "names": "진성준"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "고은지"
              },
              {
                "role": "촬영부",
                "names": "김나연"
              }
            ],
            [
              {
                "role": "조명감독",
                "names": "고건호"
              },
              {
                "role": "조명부",
                "names": "서준규"
              }
            ],
            [
              {
                "role": "동시녹음",
                "names": "이신희"
              }
            ],
            [
              {
                "role": "미술",
                "names": "이영인, 박소윤"
              },
              {
                "role": "헤메",
                "names": "최미선"
              }
            ],
            [
              {
                "role": "메이킹",
                "names": "차정한"
              }
            ],
            [
              {
                "role": "음악",
                "names": "강민호"
              },
              {
                "role": "믹싱",
                "names": "강민석"
              }
            ],
            [
              {
                "role": "색보정",
                "names": "고은지"
              },
              {
                "role": "컬러슈퍼바이저",
                "names": "박민영"
              }
            ],
            [
              {
                "role": "제작지원",
                "names": "614 프로젝트"
              }
            ],
            [
              {
                "names": "‘배우의 감독’ 단편영화 제작지원 프로젝트 시즌 2"
              }
            ],
            [
              {
                "role": "프로젝트 매니저",
                "names": "장재원"
              },
              {
                "role": "프로젝트팀",
                "names": "이연주, 설주하, 이종환, 한도협"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 0,
      "isFeaturedOnHome": true
    },
    {
      "id": "d11",
      "category": "Directing",
      "title": "문",
      "titleEn": "The Final Visit",
      "year": "2026",
      "role": "Director / Writer",
      "genre": "Drama, thriller",
      "runtime": "7min 15sec",
      "posterUrl": "https://drive.google.com/file/d/1Iemho3BGtdzB8KUPi6p21Zg1cHfda6MR/view?usp=sharing",
      "synopsis": "특별 지시로 안부 확인에 나선 복지 공무원 선우는 대상자 은규를 찾아간다. 반복되는 방문에도 문을 열어주지 않자, 선우는 끝내 창문을 통해 안으로 들어가는데…",
      "awardsList": [
        "Canon Cinema Camp 1기 작품",
        "제작지원 캐논코리아"
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1Hf6NNVK1mdS1itlp-vJrDg_7mtI6mGuI/view?usp=sharing",
        "https://drive.google.com/file/d/1t8fuxmyuZ5e72Lwj8WWn6T3TmSUG6czF/view?usp=sharing",
        "https://drive.google.com/file/d/1RUVMvHDIJ91wnQeEJMCF5S4yyJ5KpP3Y/view?usp=sharing",
        "https://drive.google.com/file/d/1Pw-lXJDbFwQ53yrPWw03T4CKCVuJvHxi/view?usp=sharing",
        "https://drive.google.com/file/d/1Iemho3BGtdzB8KUPi6p21Zg1cHfda6MR/view?usp=sharing",
        "https://drive.google.com/file/d/1MzrE5Zjs3i4EyqIjMhUNNiOtF7d8HGo4/view?usp=sharing",
        "https://drive.google.com/file/d/1WJNZmkA2IHRdvk9zmiwpxyd1KdSZUXwe/view?usp=sharing",
        "https://drive.google.com/file/d/1zUd4Mtifpsa9f-BrlN7BxDMAUVSSTQ9m/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "주연배우",
                "names": "원지윤, 차재근"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "연출",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "장석현"
              },
              {
                "role": "조명",
                "names": "김수정"
              }
            ],
            [
              {
                "role": "조감독/미술",
                "names": "정수정"
              },
              {
                "role": "동시녹음",
                "names": "이진석"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 1,
      "isFeaturedOnHome": false
    },
    {
      "id": "d1",
      "category": "Directing",
      "title": "아부지",
      "titleEn": "Panic Disorder",
      "year": "2025",
      "role": "Director / Writer",
      "genre": "Drama, Thriller",
      "runtime": "27min 20sec",
      "aspectRatio": "1.85:1",
      "videoUrl": "/assets/aistudio/________________________3b17bb41.mp4",
      "videoPosterUrl": "/assets/aistudio/_______________________ac969019.jpeg",
      "posterUrl": "https://drive.google.com/file/d/1fIbdw1dSNKyyWT4EV9rP6op-vsJnDDgX/view?usp=share_link",
      "synopsis": "어릴적 아버지의 폭력으로 집을 나온 이후, 공황장애를 얻게 된 현수. \n20년만에 누나의 부탁으로 치매에 걸린 아버지를 돌보게 된다.",
      "awardsList": [
        {
          "text": "제 4회 경기도예술영화제 대상",
          "link": "https://www.yjb0802.com/news/articleView.html?idxno=54461",
          "isFestival": true,
          "isAward": true
        },
        {
          "text": "나스 쇼트 필름페스티벌-나스어워드 2026",
          "link": "https://filmfest.nasu-fc.com/?pro=「父ちゃん」",
          "suffixText": "최우수상",
          "suffixLink": "https://www.instagram.com/p/Dfv01lqH-NL/?img_index=2",
          "isFestival": true,
          "isAward": true
        },
        {
          "text": "제18회 후쿠오카 인디펜던트 영화제 2026 경쟁 부문 (배우상, 작품상 노미네이트)",
          "link": "https://fidff.com/2026_films/competition/4929/",
          "isFestival": true
        },
        {
          "text": "제 3회 UFO 영화제 초청상영",
          "link": "https://www.instagram.com/p/DRJUAyyicC7/?img_index=2",
          "isFestival": true
        },
        {
          "text": "2026 팔마·바사스 국제 단편 영화제 U-NEXT SELECTION",
          "isFestival": true
        },
        {
          "text": "제 36회 유바리국제판타스틱영화제 국제단편경쟁",
          "link": "https://www.yubari-fanta.com/film/panic-disorder",
          "isFestival": true
        },
        {
          "text": "제 13회 목포국도1호선독립영화제 단편경쟁",
          "link": "https://nr1iff.com/filmdetail/장애물넘기/아부지",
          "isFestival": true
        },
        {
          "text": "24년 명필름 단편스쿨 수료작",
          "link": "https://www.instagram.com/p/DEE5K6PP5_8/?img_index=2"
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1UQ7MLFAol5oGzx194FkiwXu9iDBbgU8D/view?usp=sharing",
        "https://drive.google.com/file/d/1pMRDjIdPdYbtS2k3mtdtdnbWA_ZRaBlA/view?usp=sharing",
        "https://drive.google.com/file/d/1_fdg9qMJjNKVYSf45J0umlAC4qJ5cYVO/view?usp=sharing",
        "https://drive.google.com/file/d/1BEEt1b905J-tTIdnpq_1JradTYTTheGU/view?usp=sharing",
        "https://drive.google.com/file/d/1c4YXXdzakITg8GMGkBe7Y366LSCK2c3r/view?usp=sharing",
        "https://drive.google.com/file/d/1cFoMS1CAbjDNRMn8oBBZ1NZ-bAXUrnP0/view?usp=sharing",
        "https://drive.google.com/file/d/1DPauWo5EfZVZrd9X8mnggoJgF9N87xNu/view?usp=sharing",
        "https://drive.google.com/file/d/1DCBnqidn9i183w3qHiyGAbbPdWxZpKow/view?usp=sharing",
        "https://drive.google.com/file/d/1IWGRpM7FLVkIFGKdpaylpWQ-CmYRzdjV/view?usp=sharing",
        "https://drive.google.com/file/d/1Y-tTw4070eUQQYXgiLRQK8iDx8iL7bSv/view?usp=sharing",
        "https://drive.google.com/file/d/1fIIv35xD4EkhNfk4RuSZR9dLPH5DAgu0/view?usp=sharing",
        "https://drive.google.com/file/d/1FWGixIm2MQ98MWpmcUSOEtBQjjpsVVl-/view?usp=sharing",
        "https://drive.google.com/file/d/1bm4drWLGcGmxZ9GOSBvZtBCVmB8FEbHs/view?usp=sharing",
        "https://drive.google.com/file/d/1wPG19lKi8wxDh6gbnY98CoqM86nuJekI/view?usp=sharing",
        "https://drive.google.com/file/d/1dgZXTs7EnCD6rE-lk2uQqDLdg4r1kVs9/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "준식",
                "names": "임형태"
              },
              {
                "role": "현수",
                "names": "장준휘"
              },
              {
                "role": "진숙",
                "names": "안도경"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "촬감",
                "names": "고은지"
              },
              {
                "role": "포커스",
                "names": "김도현"
              },
              {
                "role": "촬조팀",
                "names": "이동현"
              }
            ],
            [
              {
                "role": "조명",
                "names": "오지식"
              }
            ],
            [
              {
                "role": "라인피디",
                "names": "김주환"
              },
              {
                "role": "제작부",
                "names": "정의산"
              }
            ],
            [
              {
                "role": "조연출",
                "names": "박민영"
              },
              {
                "role": "슬레이트",
                "names": "남진우"
              },
              {
                "role": "스크립터",
                "names": "김혜영"
              }
            ],
            [
              {
                "role": "사운드",
                "names": "황민하"
              }
            ],
            [
              {
                "role": "미술감독",
                "names": "이영인"
              },
              {
                "role": "미술부",
                "names": "고영찬"
              }
            ],
            [
              {
                "role": "헤메/특수분장",
                "names": "최미선"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 2,
      "isFeaturedOnHome": true
    },
    {
      "id": "d2",
      "category": "Directing",
      "title": "마지막 명령",
      "titleEn": "The Last Command",
      "year": "2025",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "SF",
      "runtime": "4min 32sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/18HQGrUhARjK7UTVnQyRi2GKvLzFY3KhX/view?usp=share_link",
      "synopsis": "AI가 탑재된 전투기 조종사 노아 브릭스는 기체 이상으로 도심 추락 위기에 처한다. 수백 명의 민간인을 살리기 위해, AI가 그의 희생을 요구한다",
      "awardsList": [
        {
          "text": "제 5회 금천패션영화제 경쟁작",
          "link": "https://gcfff.or.kr/2025/?p=0403&sec=A9&q=422",
          "isFestival": true
        },
        {
          "text": "제 3회 죽서 AI 영화제 장려상 수상",
          "isFestival": true,
          "isAward": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/18XM-ALuwdvh2NpLgHBSCMHolS9Gw8T_j/view?usp=sharing",
        "https://drive.google.com/file/d/1t0EOxG8aDXmB0VoJkknUiGOhSTC4NplN/view?usp=sharing",
        "https://drive.google.com/file/d/1sd_kDTynjDFmxLA3D-gca2Gepxtw7eh-/view?usp=sharing",
        "https://drive.google.com/file/d/150kMS3XEJs5zYT1tq0cJZgvSkm1xa7zo/view?usp=sharing",
        "https://drive.google.com/file/d/1gOMlDTNqNwf7GOvtH9z69dgUIZp4Qa77/view?usp=sharing",
        "https://drive.google.com/file/d/1ThTRT9esldS8L8aeTzd-Zz-FOq9kWqkm/view?usp=sharing",
        "https://drive.google.com/file/d/1M_QaLkcfvPrS2nxfNRD8MVimuirUCXEm/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "브릭스 목소리",
                "names": "박현"
              },
              {
                "role": "AI 목소리",
                "names": "노수빈"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "AI 아티스트",
                "names": "양고운, 박현, 노수빈, 남궁건"
              }
            ],
            [
              {
                "role": "음악",
                "names": "손희정"
              },
              {
                "role": "편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 3,
      "isFeaturedOnHome": false
    },
    {
      "id": "d4",
      "category": "Directing",
      "title": "친절한 바바야가",
      "titleEn": "The Kind Baba Yaga",
      "year": "2024",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "Horror, Drama",
      "runtime": "4min 32sec",
      "aspectRatio": "16:9",
      "posterUrl": "https://drive.google.com/file/d/1cygxLKvfrOUSeQZmUO57aHYhwBJBx5Uu/view?usp=share_link",
      "synopsis": "처음 할머니를 만나러 간 소년은 엄마에게 들은 마귀할멈 ‘바바야가’ 이야기 때문에 무서운 악몽을 꾼다. 하지만 실제로 만난 할머니는 다정하고 따뜻한 모습으로 소년을 맞이한다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1YXPDcB4iVGsuiRtcLyx2EUhtHrQT53jr/view?usp=sharing",
        "https://drive.google.com/file/d/1BdeT6IU23zz9Hfv7oKtEZa_aK4rwarIn/view?usp=sharing",
        "https://drive.google.com/file/d/1KoHFdyfKajUVfXB9bvmCPdgrZPsQSFjw/view?usp=sharing",
        "https://drive.google.com/file/d/1k6mWWO4Q-eFHD3_N7LHX5f4TjFIZc_oZ/view?usp=sharing",
        "https://drive.google.com/file/d/1cWt6fT3UyYRu3He8HBmc7qft4VWd-Lya/view?usp=sharing",
        "https://drive.google.com/file/d/1LIbWANoQjXEWQKiNA1LtgJ1kF76atpVN/view?usp=sharing",
        "https://drive.google.com/file/d/1NYXg0ZHG4tWPQrXxyoqI8-CPHqsCt5V-/view?usp=sharing",
        "https://drive.google.com/file/d/1txGOnscqEEw__b3uZ02e758I2e_dsjB3/view?usp=sharing",
        "https://drive.google.com/file/d/1078NKv-vlstSvPy2pa3d-fD5yWN5VhRT/view?usp=sharing",
        "https://drive.google.com/file/d/1Cx8JDEyBs-997fPKwmmtSG6YSWXQqswV/view?usp=sharing",
        "https://drive.google.com/file/d/1xTIddT-udyF2XHSXZl71bbCq5sWMRW25/view?usp=sharing",
        "https://drive.google.com/file/d/1JUxa7DopJjm0pA2f-6q8emjAZqnamJT2/view?usp=sharing",
        "https://drive.google.com/file/d/1CEduH-qWxZi86N-2JgTAVe-eYSphC23j/view?usp=sharing",
        "https://drive.google.com/file/d/1JA6SqjQJPWoBBEXTc5_0p-T6aIj54lRo/view?usp=sharing",
        "https://drive.google.com/file/d/1qUOs26LH6m_SCcFNftm-I9j3oESoYnGc/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "AI 아티스트",
                "names": "이다빈, 김성윤, 신애리"
              }
            ],
            [
              {
                "role": "음악 및 사운드 디자인",
                "names": "손희정"
              },
              {
                "role": "편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 4,
      "isFeaturedOnHome": false
    },
    {
      "id": "d3",
      "category": "Directing",
      "title": "도애의 시간",
      "titleEn": "Minmotion Syndrome",
      "year": "2024",
      "role": "Director / Writer",
      "genre": "Fantasy, Thriller",
      "runtime": "20min 10sec",
      "aspectRatio": "2:1",
      "videoUrl": "/assets/aistudio/_______________fa3ca49d.mp4",
      "videoPosterUrl": "/assets/aistudio/____________________________1d1d106e.jpg",
      "posterUrl": "https://drive.google.com/file/d/1R6YheFAS7qbKeM0PWPcKincVqvhATKjy/view?usp=share_link",
      "synopsis": "“죽은 사람 무덤 앞에서 춤을 추면, 그 사람의 영혼을 부를 수 있다.” \n지애는 아버지의 무덤 앞에서 탭 댄스를 추려고 한다. \n도애는 그런 언니가 미쳤다고만 생각했다.",
      "awardsList": [
        {
          "text": "24년 11회 목포국도1호선독립영화제 도움닫기 작품상",
          "link": "https://www.instagram.com/p/C-XksNshhud/?img_index=1",
          "isFestival": true,
          "isAward": true
        },
        {
          "text": "2024 김해시민영화제 초청상영",
          "link": "https://blog.naver.com/cornertheate/223632946096",
          "isFestival": true
        },
        {
          "text": "제 1회 느림독립영화제 입상",
          "link": "https://www.instagram.com/p/DOoHJX_k4Gk/",
          "isFestival": true,
          "isAward": true
        },
        {
          "text": "경기갭이어프로그램 지원작"
        },
        {
          "text": "씨네필 매거진 리뷰 기사",
          "link": "http://www.cinephile.kr/news/articleView.html?idxno=571"
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1jnM76xd-NCiqlYCPqErZB4B8jWWSCZzx/view?usp=sharing",
        "https://drive.google.com/file/d/1FB3XoXveRqvLpokzY-5_gFrRZGm8AhbV/view?usp=sharing",
        "https://drive.google.com/file/d/1ksb4tPTiHQVVy3ip382kBbv7uWezp5Na/view?usp=sharing",
        "https://drive.google.com/file/d/1bl2rYa2s9x42_TTBwIZHz68mSMwqmKTH/view?usp=sharing",
        "https://drive.google.com/file/d/1j9af3a2zMHpp2CAaw2pLZv8EVkEPN2-2/view?usp=sharing",
        "https://drive.google.com/file/d/1NONP4-3rPPETu9zHN4Ctz8VqnFV2DKAe/view?usp=sharing",
        "https://drive.google.com/file/d/1lL988NrBTZ6wSwarfRijFwWIKLf-V32Q/view?usp=sharing",
        "https://drive.google.com/file/d/1Mc2UU9o0gbQ23dVuEgFfSSMk9HKwjF2_/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "도애",
                "names": "정세현"
              },
              {
                "role": "지애",
                "names": "표지은"
              },
              {
                "role": "아빠",
                "names": "이시영"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "피디",
                "names": "강경필"
              },
              {
                "role": "라인피디",
                "names": "이시영"
              },
              {
                "role": "제작부",
                "names": "김성신"
              }
            ],
            [
              {
                "role": "조연출",
                "names": "김수빈"
              },
              {
                "role": "스크립터",
                "names": "김지현"
              },
              {
                "role": "연출부",
                "names": "정재희, 이영인"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "주황룡"
              },
              {
                "role": "촬영팀",
                "names": "김진혁, 김민성, 장아현"
              }
            ],
            [
              {
                "role": "조명",
                "names": "윤찬우"
              },
              {
                "role": "조명팀",
                "names": "고건호"
              }
            ],
            [
              {
                "role": "동시녹음",
                "names": "황민하"
              }
            ],
            [
              {
                "role": "미술 감독",
                "names": "이채린 [램레이드]"
              },
              {
                "role": "아트 퍼실레이터",
                "names": "한주예슬 [램레이드]"
              }
            ],
            [
              {
                "role": "의상",
                "names": "박희원"
              },
              {
                "role": "헤어메이크업/특수분장",
                "names": "최미선"
              }
            ],
            [
              {
                "role": "음악",
                "names": "손희정"
              },
              {
                "role": "믹싱",
                "names": "강민석, 김현준"
              }
            ],
            [
              {
                "role": "색보정",
                "names": "윤민우"
              },
              {
                "role": "편집",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "장소 협조",
                "names": "불광사"
              }
            ],
            [
              {
                "role": "제작지원",
                "names": "경기 청년 갭이어 프로그램, 청계자유발도르프학교"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 5,
      "isFeaturedOnHome": true
    },
    {
      "id": "d6",
      "category": "Directing",
      "title": "그린비치",
      "year": "2023",
      "role": "Director / Writer / Cinematographer",
      "isFeature": true,
      "genre": "Mystery",
      "runtime": "63min 47sec",
      "aspectRatio": "2.35:1",
      "videoUrl": "/assets/aistudio/________________________________8e529f00.mp4",
      "posterUrl": "https://drive.google.com/file/d/1deNl-oHGpSjmVxd5CbFZovAMTsyAFLPm/view?usp=share_link",
      "description": "\"우리도 그린스크린처럼\n‘나’라는 역할에서 벗어나, 무한한 가능성을 가질 순 없는 걸까.\"",
      "synopsis": "해변에서 녹색 페인트를 뒤집어쓰고 실종된 의문의 여자 \n\n'서이서'\n\n세영은 해변에서 그녀가 버린 필름을 우연히 발견한다.\n그리고 그녀의 존재가 궁금해진 세영은 이서를 찾기 위해 \n필름 안에 들어 있던 사진들을 전시하기로 결심한다.\n\n세영은 사진전에 찾아온 이서의 전 애인 동우와 절친 해주를 인터뷰하며 \n이서가 어떤 사람이었을지를 묻는다.\n\n그런데 동우와 해주가 회상하는 이서는 마치 다른 사람인 듯 매우 다르다.\n대체 서이서는 어떤 사람이었을까. 세영이 혼란스러워 할 때쯤\n\n진짜 서이서가 사진전에 찾아오는데...",
      "awardsList": [
        {
          "text": "백일안에 백만원으로 백분짜리 장편영화 찍기 프로젝트"
        },
        {
          "text": "프로젝트 백백백",
          "link": "https://tumblbug.com/projectonehundred"
        },
        {
          "text": "한국영상자료원 상영"
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1y99mPVzrkYVLQpxYWCZxtVDdgy0EqmxG/view?usp=sharing",
        "https://drive.google.com/file/d/1D58dsG2_n2a30GBY3ew5w5C9wZGQxS7X/view?usp=sharing",
        "https://drive.google.com/file/d/1rJKin0iRjrVxpTqQ68aL9yFnWyN6EjTA/view?usp=sharing",
        "https://drive.google.com/file/d/1scjH63hLB69k_CRX-tgOJmCjbUCad0Mq/view?usp=sharing",
        "https://drive.google.com/file/d/14p9_gR9s2SNQmh3KLsqSnO5jS7vFhbzE/view?usp=sharing",
        "https://drive.google.com/file/d/16eucW2usOfKSYg5byl7VztpuuGx1BTKL/view?usp=sharing",
        "https://drive.google.com/file/d/1EP41w7CnfkVir2x8odkOTX7R6Z1Jt2dL/view?usp=sharing",
        "https://drive.google.com/file/d/16d5XuOevwAf0G8p14NTJl0xGC0baeGPp/view?usp=sharing",
        "https://drive.google.com/file/d/1uw2ZVLyeXbGeDbR9yfADuhkYUeqbMBZn/view?usp=sharing",
        "https://drive.google.com/file/d/1jv05xlAN6gUnbFh3IHUNLL1OnMyot3gn/view?usp=sharing",
        "https://drive.google.com/file/d/1E2uvJ8kb2pUJy6VKZFDN84_IQ-dMpXJ_/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "세영",
                "names": "한가람"
              },
              {
                "role": "이서",
                "names": "박지원"
              },
              {
                "role": "동우",
                "names": "박현"
              }
            ],
            [
              {
                "role": "해주",
                "names": "박예나"
              },
              {
                "role": "두영",
                "names": "김남우"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "제작",
                "names": "프로젝트 백백백"
              }
            ],
            [
              {
                "role": "“백만원으로, 백일동안, 백분짜리 장편영화 만들기”",
                "names": "남궁건, 박지원, 한가람, 박현, 박예나, 강경필, 고영찬, 정석원, 김성신, 김효신"
              }
            ],
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              },
              {
                "role": "촬영",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "프로듀서",
                "names": "강경필"
              },
              {
                "role": "제작부",
                "names": "고영찬, 정석원"
              }
            ],
            [
              {
                "role": "다큐멘터리",
                "names": "김성신, 김효신"
              },
              {
                "role": "현장지원",
                "names": "이원찬, 강정국, 안나영"
              }
            ],
            [
              {
                "role": "이서 의상 디자인",
                "names": "박지원"
              },
              {
                "role": "이서 의상 제작 어드바이스",
                "names": "고영희"
              },
              {
                "role": "이서 의상 제작",
                "names": "박희원"
              }
            ],
            [
              {
                "role": "음악",
                "names": "강민호"
              },
              {
                "role": "ADR",
                "names": "강민호"
              },
              {
                "role": "믹싱",
                "names": "홍택현"
              }
            ],
            [
              {
                "role": "편집",
                "names": "윤민우"
              },
              {
                "role": "DI",
                "names": "윤민우"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 6,
      "isFeaturedOnHome": false
    },
    {
      "id": "d5",
      "category": "Directing",
      "title": "겨울바람",
      "titleEn": "Winter Wind",
      "year": "2023",
      "role": "Director / Writer",
      "genre": "Drama",
      "runtime": "18min 16sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/1Q-lZqX-7G07EUEqAZPPMys_3MpJx2mRO/view?usp=share_link",
      "synopsis": "1주년, 2주년, 3주년... 선제와 이수는 늘 한강에서 자전거를 타곤 했다. \n4주년인 오늘도 그들은 한강에 가기로 약속한다.  \n하지만 거부할 수 없는 제안으로 둘의 4주년은 흔들리게 된다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1HYVuU4LA3erbfhMlUOh6psB_UEdvq2B-/view?usp=sharing",
        "https://drive.google.com/file/d/1X6Z4vfmJOdAp9PmGNF_PBwpb2fF2oCWc/view?usp=sharing",
        "https://drive.google.com/file/d/1cDTobV-wekZLG5qUIfkrqzqDJRHkfKFu/view?usp=sharing",
        "https://drive.google.com/file/d/1LiUH-Ho70FZizWcqRjomh4S3Pme7hKAc/view?usp=sharing",
        "https://drive.google.com/file/d/1tJZHYQKDIBpiX-nZ4QlW2hevm2K1iJvS/view?usp=sharing",
        "https://drive.google.com/file/d/1jKXHJMD1vS-2zoywmZzpiOUDYSkMneBI/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "이수",
                "names": "박현"
              },
              {
                "role": "선제",
                "names": "박예나"
              }
            ],
            [
              {
                "role": "주희",
                "names": "김경연"
              },
              {
                "role": "우진",
                "names": "신준원"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              },
              {
                "role": "조연출",
                "names": "강정국"
              },
              {
                "role": "스크립터",
                "names": "안나영"
              }
            ],
            [
              {
                "role": "프로듀서",
                "names": "이시영"
              },
              {
                "role": "제작부",
                "names": "강규현"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "송진욱"
              },
              {
                "role": "촬영부",
                "names": "FARNAZ"
              }
            ],
            [
              {
                "role": "동시녹음",
                "names": "한상진"
              }
            ],
            [
              {
                "role": "음악",
                "names": "최윤신"
              },
              {
                "role": "편집/DI",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "메이킹",
                "names": "신나무, 한가람"
              }
            ],
            [
              {
                "role": "장소제공",
                "names": "(주)봄봄유통, 블루몽드"
              }
            ],
            [
              {
                "role": "감사한분들",
                "names": "고영찬, 김지훈, 이범규, 장재원"
              }
            ],
            [
              {
                "role": "후원",
                "names": "권순식, 남궁경, 남궁미, 남궁정, 백영화, 이시영, 황의순"
              }
            ],
            [
              {
                "names": "한겨례 단편영화 만들기 4기 · 안에서부터, 밖으로부터"
              }
            ],
            [
              {
                "role": "지도스승",
                "names": "차성덕"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 7,
      "isFeaturedOnHome": false
    },
    {
      "id": "d9",
      "category": "Directing",
      "title": "학의로에서 안녕",
      "year": "2022",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "SF",
      "runtime": "5min",
      "aspectRatio": "16:9",
      "posterUrl": "https://drive.google.com/file/d/1Qmrz_eNzzbmU2h92oWDdVV-2Vin8TCJd/view?usp=share_link",
      "synopsis": "남자는 여자를 사랑했다. 그녀가 AI라는 사실을 알기 전까지는.",
      "awardsList": [
        {
          "text": "2023 볼리 공모전 특별상 수상작",
          "isFestival": true,
          "isAward": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/16Oyx0pRvC_zgGrf9BMAAzoJ5Kzjn68g9/view?usp=sharing",
        "https://drive.google.com/file/d/1-_1GxhGPhr8rhUkDR-O560GJcFyMKau2/view?usp=sharing",
        "https://drive.google.com/file/d/1aqTjXKxc7VwWq4dSxijaq1ReKYu1O-Z0/view?usp=sharing",
        "https://drive.google.com/file/d/1wttWdvt-rbNxUROzcXVhsd6VTGUkgSYf/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "여자",
                "names": "오토하(클로바더빙)"
              },
              {
                "role": "남자",
                "names": "다이키(클로바더빙)"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독/촬영/편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 8,
      "isFeaturedOnHome": false
    },
    {
      "id": "d8",
      "category": "Directing",
      "title": "주연배우계약서",
      "year": "2022",
      "role": "Director",
      "genre": "Mystery, Thriller",
      "runtime": "18min 6sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/12roadQ2TWm6BvlQXKOs02Pya5fOCG3mH/view?usp=share_link",
      "synopsis": "유명한 영화배우가 되고 싶은 수현은 오디션을 보지만 잘 되지 않는다. 술집에서 오디션 봤던 영화의 작가를 발견한 수현은, 그녀의 마음을 사서 역할을 얻고자 한다. 하지만 결국 도착한 촬영장에는 끔찍한 일들만 그를 기다리고 있었다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1uT2w9o9gCljPKCEawNGTSQynBcT14zuu/view?usp=sharing",
        "https://drive.google.com/file/d/1sf12cOvTYWsr_tGpVvbdrsiygGd9KkGl/view?usp=sharing",
        "https://drive.google.com/file/d/1AH8uEpVHOoZWw5UvClHSbxIzMljAhZ49/view?usp=sharing",
        "https://drive.google.com/file/d/131IU17kVrM2fqjm2QWDT8Xjf3fINtkx5/view?usp=sharing",
        "https://drive.google.com/file/d/1zs4_w8RdgGx8Fhe6GGcLGd0TKncucpbN/view?usp=sharing",
        "https://drive.google.com/file/d/15CPb0N8cBBFRCqMCM50DsqaTXH0MNz2I/view?usp=sharing",
        "https://drive.google.com/file/d/1w7ny78dpkPIlu60sax7WxrS7fuAJKOPV/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "수현",
                "names": "김민재"
              },
              {
                "role": "작가",
                "names": "김세진"
              },
              {
                "role": "정훈",
                "names": "이경민"
              }
            ],
            [
              {
                "role": "혜윤",
                "names": "정하영"
              },
              {
                "role": "감독",
                "names": "김익태"
              },
              {
                "role": "스탭",
                "names": "신준원"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "감독",
                "names": "남궁건"
              },
              {
                "role": "각본",
                "names": "송진욱"
              },
              {
                "role": "조연출",
                "names": "한가람"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "유형준"
              },
              {
                "role": "동시녹음",
                "names": "김다정"
              }
            ],
            [
              {
                "role": "장소제공",
                "names": "아이엠 연기학원, 원하프 라운지 펍"
              }
            ],
            [
              {
                "role": "장비지원",
                "names": "파주타이포그라피, 480p렌탈, CN렌탈"
              }
            ],
            [
              {
                "role": "각본 자문",
                "names": "이영인, 김채리, 허다희"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 9,
      "isFeaturedOnHome": false
    },
    {
      "id": "d7",
      "category": "Directing",
      "title": "EAST",
      "year": "2022",
      "role": "Director / Writer",
      "genre": "Drama",
      "runtime": "22min",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/1JbqKqgfxU4dc8DxjeVbrHaFT5lbKanlS/view?usp=share_link",
      "synopsis": "“시 같은 이야기는 아무도 안 봐. 기.승.전.결이 있어야지.” \n운 좋게 초단편 소설을 기고할 기회를 얻은 현은 자신의 오랜 꿈이 담긴 시 수첩을 집어 던져버린다. 현의 소설이 시 같아서 재미없다는 편집장의 지속적인 피드백 때문이다. \n\n“누구나 가슴 속에 묵직한 돌을 품고 산데.” \n자신의 오랜 꿈, 사회복지사가 된 선우는 할머니 할아버지들에게 점점 차가워지는 자신을 발견하며 자꾸만 커져가는 응어리를 해소하지 못하고 우울증을 앓는다. \n\n한 때 자신의 꿈을 이야기하며 희망을 공유했던 현과 선우는 같은 집에 살지만 이제 더이상 대화하지 않는다. 서로에게 속삭였던 이상적인 미래와 현재의 괴리가 자꾸만 그들을 멀어지게 한다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1KkNVKK0230aIjbR6BTOd5cAV3gk5DASM/view?usp=sharing",
        "https://drive.google.com/file/d/11qSOHsjqsyrYuKxwmVOC6MjZbqHYbTdo/view?usp=sharing",
        "https://drive.google.com/file/d/15HJwrTnfMhi6b8s9fV9OKAKPf7zWJLL-/view?usp=sharing",
        "https://drive.google.com/file/d/1N0MWGL0IivBwT63CZv_uu41FkAZqD29G/view?usp=sharing",
        "https://drive.google.com/file/d/1f5vn-9QNFedqM5LK74BmJFhiDe97ighB/view?usp=sharing",
        "https://drive.google.com/file/d/1IUxImeECfSNfHDr5rDKVlFSEJpdrYnqj/view?usp=sharing",
        "https://drive.google.com/file/d/1_IMUTya6Zivf7B86LC_uZEMSxuk5K5Cf/view?usp=sharing",
        "https://drive.google.com/file/d/1EjteuDYGyOW_HAly4T8U2CGPmKm7ybw2/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "현",
                "names": "박현"
              },
              {
                "role": "선우",
                "names": "박예나"
              }
            ],
            [
              {
                "role": "가람",
                "names": "한가람"
              },
              {
                "role": "편집장",
                "names": "고경이"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              },
              {
                "role": "조연출/스크립터",
                "names": "강경필"
              }
            ],
            [
              {
                "role": "투자",
                "names": "고영찬, 백영화, 모빌리파파"
              }
            ],
            [
              {
                "role": "촬영감독",
                "names": "김지현, 남궁건"
              },
              {
                "role": "촬영지원",
                "names": "박채린"
              }
            ],
            [
              {
                "role": "동시녹음",
                "names": "한상진, 김성신, 최종헌"
              }
            ],
            [
              {
                "role": "음악감독",
                "names": "강민호"
              },
              {
                "role": "사운드믹싱",
                "names": "강민호"
              }
            ],
            [
              {
                "role": "편집",
                "names": "남궁건, 송진욱"
              }
            ],
            [
              {
                "role": "스토리보드작가",
                "names": "강민서, 송진욱"
              },
              {
                "role": "포스터디자인",
                "names": "강민서"
              },
              {
                "role": "손글씨",
                "names": "고동균"
              }
            ],
            [
              {
                "role": "장소제공",
                "names": "김성신, 김진수, 참방, 청계장애인주간보호시설"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 10,
      "isFeaturedOnHome": false
    },
    {
      "id": "d10",
      "category": "Directing",
      "title": "나는 프랑스로 갈 거야",
      "year": "2019",
      "role": "Director / Writer",
      "genre": "Drama",
      "runtime": "18min 20sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/1tH_5ABCaUUwYBHPfTv5CKmRhvBNmwCLz/view?usp=share_link",
      "synopsis": "글을 쓰고 싶고, 프랑스로 떠나고 싶다는 막연한 꿈을 품은 연수와 수연은  \n매일 같은 방, 같은 침대에서 꿈만 꾸며 하루를 보낸다. \n무엇이 두려운지도 모른 채 사랑의 뒤에 숨어, 각자의 꿈을 미뤄온 두 사람. \n떠나는 선택과 남는 선택이 갈라지는 순간, 멈춰 있던 시간은 비로소 움직이기 시작한다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1JVVJj5ApVXo9WunWRitn0toYQ-30luTk/view?usp=share_link",
        "https://drive.google.com/file/d/1hqiNkit1nJOdEnxoMe3KO6PqMa1avL6n/view?usp=share_link",
        "https://drive.google.com/file/d/1uXgLDgeFZ5DPaTuf271rsSxVLVU1lA9L/view?usp=share_link",
        "https://drive.google.com/file/d/1hBB8_WaMhOm4NB4um1QCbKVisFTlkIEy/view?usp=share_link",
        "https://drive.google.com/file/d/134euyFwfvYNuJIbnLmRZGT46iaK5kRql/view?usp=sharing",
        "https://drive.google.com/file/d/1ZGHuKi3vceonaekDu50iBsqApuXTpKnH/view?usp=sharing",
        "https://drive.google.com/file/d/1aQOviLrouy69Hgj6h_hbfTPfzkcrCl9v/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "연수",
                "names": "송진욱"
              },
              {
                "role": "수연",
                "names": "한가람"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "제작",
                "names": "집단적 독재"
              }
            ],
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "촬영",
                "names": "장윤선, 남궁건, 송진욱"
              },
              {
                "role": "사운드",
                "names": "한상진"
              }
            ],
            [
              {
                "role": "편집",
                "names": "남궁건"
              },
              {
                "role": "색보정",
                "names": "강민서, 남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 11,
      "isFeaturedOnHome": false
    },
    {
      "id": "ai1",
      "category": "AI Film",
      "title": "마지막 명령",
      "titleEn": "The Last Command",
      "year": "2025",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "SF",
      "runtime": "4min 32sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/18HQGrUhARjK7UTVnQyRi2GKvLzFY3KhX/view?usp=share_link",
      "synopsis": "AI가 탑재된 전투기 조종사 노아 브릭스는 기체 이상으로 도심 추락 위기에 처한다.",
      "awardsList": [
        {
          "text": "제 5회 금천패션영화제 경쟁작",
          "link": "https://gcfff.or.kr/2025/?p=0403&sec=A9&q=422",
          "isFestival": true
        },
        {
          "text": "제 3회 죽서 AI 영화제 장려상 수상",
          "isFestival": true,
          "isAward": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/18XM-ALuwdvh2NpLgHBSCMHolS9Gw8T_j/view?usp=sharing",
        "https://drive.google.com/file/d/1t0EOxG8aDXmB0VoJkknUiGOhSTC4NplN/view?usp=sharing",
        "https://drive.google.com/file/d/1sd_kDTynjDFmxLA3D-gca2Gepxtw7eh-/view?usp=sharing",
        "https://drive.google.com/file/d/150kMS3XEJs5zYT1tq0cJZgvSkm1xa7zo/view?usp=sharing",
        "https://drive.google.com/file/d/1gOMlDTNqNwf7GOvtH9z69dgUIZp4Qa77/view?usp=sharing",
        "https://drive.google.com/file/d/1ThTRT9esldS8L8aeTzd-Zz-FOq9kWqkm/view?usp=sharing",
        "https://drive.google.com/file/d/1M_QaLkcfvPrS2nxfNRD8MVimuirUCXEm/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "브릭스 목소리",
                "names": "박현"
              },
              {
                "role": "AI 목소리",
                "names": "노수빈"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "AI 아티스트",
                "names": "양고운, 박현, 노수빈, 남궁건"
              }
            ],
            [
              {
                "role": "음악",
                "names": "손희정"
              },
              {
                "role": "편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 12,
      "isFeaturedOnHome": false
    },
    {
      "id": "ai2",
      "category": "AI Film",
      "title": "친절한 바바야가",
      "titleEn": "The Kind Baba Yaga",
      "year": "2024",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "Horror, Drama",
      "runtime": "4min 32sec",
      "aspectRatio": "16:9",
      "posterUrl": "https://drive.google.com/file/d/1cygxLKvfrOUSeQZmUO57aHYhwBJBx5Uu/view?usp=share_link",
      "synopsis": "처음 할머니를 만나러 간 소년은 엄마에게 들은 마귀할멈 ‘바바야가’ 이야기 때문에 무서운 악몽을 꾼다.",
      "stillPhotos": [
        "https://drive.google.com/file/d/1YXPDcB4iVGsuiRtcLyx2EUhtHrQT53jr/view?usp=sharing",
        "https://drive.google.com/file/d/1BdeT6IU23zz9Hfv7oKtEZa_aK4rwarIn/view?usp=sharing",
        "https://drive.google.com/file/d/1KoHFdyfKajUVfXB9bvmCPdgrZPsQSFjw/view?usp=sharing",
        "https://drive.google.com/file/d/1k6mWWO4Q-eFHD3_N7LHX5f4TjFIZc_oZ/view?usp=sharing",
        "https://drive.google.com/file/d/1cWt6fT3UyYRu3He8HBmc7qft4VWd-Lya/view?usp=sharing",
        "https://drive.google.com/file/d/1LIbWANoQjXEWQKiNA1LtgJ1kF76atpVN/view?usp=sharing",
        "https://drive.google.com/file/d/1NYXg0ZHG4tWPQrXxyoqI8-CPHqsCt5V-/view?usp=sharing",
        "https://drive.google.com/file/d/1txGOnscqEEw__b3uZ02e758I2e_dsjB3/view?usp=sharing",
        "https://drive.google.com/file/d/1078NKv-vlstSvPy2pa3d-fD5yWN5VhRT/view?usp=sharing",
        "https://drive.google.com/file/d/1Cx8JDEyBs-997fPKwmmtSG6YSWXQqswV/view?usp=sharing",
        "https://drive.google.com/file/d/1xTIddT-udyF2XHSXZl71bbCq5sWMRW25/view?usp=sharing",
        "https://drive.google.com/file/d/1JUxa7DopJjm0pA2f-6q8emjAZqnamJT2/view?usp=sharing",
        "https://drive.google.com/file/d/1CEduH-qWxZi86N-2JgTAVe-eYSphC23j/view?usp=sharing",
        "https://drive.google.com/file/d/1JA6SqjQJPWoBBEXTc5_0p-T6aIj54lRo/view?usp=sharing",
        "https://drive.google.com/file/d/1qUOs26LH6m_SCcFNftm-I9j3oESoYnGc/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "AI 아티스트",
                "names": "이다빈, 김성윤, 신애리"
              }
            ],
            [
              {
                "role": "음악 및 사운드 디자인",
                "names": "손희정"
              },
              {
                "role": "편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 13,
      "isFeaturedOnHome": false
    },
    {
      "id": "ai3",
      "category": "AI Film",
      "title": "학의로에서 안녕",
      "year": "2022",
      "role": "Director / Writer",
      "isAI": true,
      "genre": "SF",
      "runtime": "5min",
      "aspectRatio": "16:9",
      "posterUrl": "https://drive.google.com/file/d/1Qmrz_eNzzbmU2h92oWDdVV-2Vin8TCJd/view?usp=share_link",
      "synopsis": "남자는 여자를 사랑했다. 그녀가 AI라는 사실을 알기 전까지는.",
      "awardsList": [
        {
          "text": "2023 볼리 공모전 특별상 수상작",
          "isFestival": true,
          "isAward": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/16Oyx0pRvC_zgGrf9BMAAzoJ5Kzjn68g9/view?usp=sharing",
        "https://drive.google.com/file/d/1-_1GxhGPhr8rhUkDR-O560GJcFyMKau2/view?usp=sharing",
        "https://drive.google.com/file/d/1aqTjXKxc7VwWq4dSxijaq1ReKYu1O-Z0/view?usp=sharing",
        "https://drive.google.com/file/d/1wttWdvt-rbNxUROzcXVhsd6VTGUkgSYf/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "여자",
                "names": "오토하(클로바더빙)"
              },
              {
                "role": "남자",
                "names": "다이키(클로바더빙)"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "각본/감독/촬영/편집",
                "names": "남궁건"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 14,
      "isFeaturedOnHome": false
    },
    {
      "id": "c0",
      "category": "Cinematography",
      "title": "그린비치",
      "year": "2023",
      "role": "Director / Writer / Cinematographer",
      "isFeature": true,
      "genre": "Mystery",
      "runtime": "63min 47sec",
      "aspectRatio": "2.35:1",
      "videoUrl": "/assets/aistudio/________________________________8e529f00.mp4",
      "posterUrl": "https://drive.google.com/file/d/1deNl-oHGpSjmVxd5CbFZovAMTsyAFLPm/view?usp=share_link",
      "description": "\"우리도 그린스크린처럼\n‘나’라는 역할에서 벗어나, 무한한 가능성을 가질 순 없는 걸까.\"",
      "synopsis": "해변에서 녹색 페인트를 뒤집어쓰고 실종된 의문의 여자 \n\n'서이서'\n\n세영은 해변에서 그녀가 버린 필름을 우연히 발견한다.\n그리고 그녀의 존재가 궁금해진 세영은 이서를 찾기 위해 \n필름 안에 들어 있던 사진들을 전시하기로 결심한다.\n\n세영은 사진전에 찾아온 이서의 전 애인 동우와 절친 해주를 인터뷰하며 \n이서가 어떤 사람이었을지를 묻는다.\n\n그런데 동우와 해주가 회상하는 이서는 마치 다른 사람인 듯 매우 다르다.\n대체 서이서는 어떤 사람이었을까. 세영이 혼란스러워 할 때쯤\n\n진짜 서이서가 사진전에 찾아오는데...",
      "awardsList": [
        {
          "text": "백일안에 백만원으로 백분짜리 장편영화 찍기 프로젝트"
        },
        {
          "text": "프로젝트 백백백",
          "link": "https://tumblbug.com/projectonehundred"
        },
        {
          "text": "한국영상자료원 상영"
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1y99mPVzrkYVLQpxYWCZxtVDdgy0EqmxG/view?usp=sharing",
        "https://drive.google.com/file/d/1D58dsG2_n2a30GBY3ew5w5C9wZGQxS7X/view?usp=sharing",
        "https://drive.google.com/file/d/1rJKin0iRjrVxpTqQ68aL9yFnWyN6EjTA/view?usp=sharing",
        "https://drive.google.com/file/d/1scjH63hLB69k_CRX-tgOJmCjbUCad0Mq/view?usp=sharing",
        "https://drive.google.com/file/d/14p9_gR9s2SNQmh3KLsqSnO5jS7vFhbzE/view?usp=sharing",
        "https://drive.google.com/file/d/16eucW2usOfKSYg5byl7VztpuuGx1BTKL/view?usp=sharing",
        "https://drive.google.com/file/d/1EP41w7CnfkVir2x8odkOTX7R6Z1Jt2dL/view?usp=sharing",
        "https://drive.google.com/file/d/16d5XuOevwAf0G8p14NTJl0xGC0baeGPp/view?usp=sharing",
        "https://drive.google.com/file/d/1uw2ZVLyeXbGeDbR9yfADuhkYUeqbMBZn/view?usp=sharing",
        "https://drive.google.com/file/d/1jv05xlAN6gUnbFh3IHUNLL1OnMyot3gn/view?usp=sharing",
        "https://drive.google.com/file/d/1E2uvJ8kb2pUJy6VKZFDN84_IQ-dMpXJ_/view?usp=sharing"
      ],
      "credits": [
        {
          "title": "나온 사람들",
          "groups": [
            [
              {
                "role": "세영",
                "names": "한가람"
              },
              {
                "role": "이서",
                "names": "박지원"
              },
              {
                "role": "동우",
                "names": "박현"
              }
            ],
            [
              {
                "role": "해주",
                "names": "박예나"
              },
              {
                "role": "두영",
                "names": "김남우"
              }
            ]
          ]
        },
        {
          "title": "만든 사람들",
          "groups": [
            [
              {
                "role": "제작",
                "names": "프로젝트 백백백"
              }
            ],
            [
              {
                "role": "“백만원으로, 백일동안, 백분짜리 장편영화 만들기”",
                "names": "남궁건, 박지원, 한가람, 박현, 박예나, 강경필, 고영찬, 정석원, 김성신, 김효신"
              }
            ],
            [
              {
                "role": "각본/감독",
                "names": "남궁건"
              },
              {
                "role": "촬영",
                "names": "남궁건"
              }
            ],
            [
              {
                "role": "프로듀서",
                "names": "강경필"
              },
              {
                "role": "제작부",
                "names": "고영찬, 정석원"
              }
            ],
            [
              {
                "role": "다큐멘터리",
                "names": "김성신, 김효신"
              },
              {
                "role": "현장지원",
                "names": "이원찬, 강정국, 안나영"
              }
            ],
            [
              {
                "role": "이서 의상 디자인",
                "names": "박지원"
              },
              {
                "role": "이서 의상 제작 어드바이스",
                "names": "고영희"
              },
              {
                "role": "이서 의상 제작",
                "names": "박희원"
              }
            ],
            [
              {
                "role": "음악",
                "names": "강민호"
              },
              {
                "role": "ADR",
                "names": "강민호"
              },
              {
                "role": "믹싱",
                "names": "홍택현"
              }
            ],
            [
              {
                "role": "편집",
                "names": "윤민우"
              },
              {
                "role": "DI",
                "names": "윤민우"
              }
            ]
          ]
        }
      ],
      "isPublic": true,
      "sortOrder": 15,
      "isFeaturedOnHome": false
    },
    {
      "id": "c1",
      "category": "Cinematography",
      "title": "사라짐을 기억하는 사라지는 ㅁ",
      "year": "2023",
      "role": "Cinematographer / Editor / DI",
      "genre": "Dance",
      "runtime": "7min 26sec",
      "aspectRatio": "4:3",
      "posterUrl": "https://drive.google.com/file/d/1yLEA0j6ZZ_Yxz_8GsZe6rKsL9PcItj7-/view?usp=share_link",
      "synopsis": "사라짐을 기억하는 사라지는 ㅁ",
      "stillPhotos": [
        "https://drive.google.com/file/d/1J82c1X7klc3qhCayvAOEvKip9uBOkZYG/view?usp=sharing",
        "https://drive.google.com/file/d/1queA_vmlfHckgl5PQANtqJQdij-2Mwj9/view?usp=sharing",
        "https://drive.google.com/file/d/1i_haSqkTWJqMu1n6zHQESqJiFC5rWmsV/view?usp=sharing",
        "https://drive.google.com/file/d/1g4gyDBHhopuFd0c2RDKE2cY7HrnrJIE_/view?usp=sharing",
        "https://drive.google.com/file/d/1JXC1N4T5xqgJprQisQPXK5HT1EJNE_Aj/view?usp=sharing",
        "https://drive.google.com/file/d/18qED5THl_86bFsCVYw4Wu_7bdOtWlhgQ/view?usp=sharing",
        "https://drive.google.com/file/d/1SxNFkS0a_MDHJYWjV1l4sq3SJQ60DHAG/view?usp=sharing",
        "https://drive.google.com/file/d/1d3muENUYwzmlCUXSCtb7wwyvRocOGR5U/view?usp=sharing",
        "https://drive.google.com/file/d/1MvyBU4lfjpeYTyDZC9stPFRmdWZFzq3j/view?usp=sharing",
        "https://drive.google.com/file/d/1OIEfMrhqSnW3nKvpxVuf5tcNhVY0poht/view?usp=sharing"
      ],
      "isPublic": true,
      "sortOrder": 16,
      "isFeaturedOnHome": false
    },
    {
      "id": "c2",
      "category": "Cinematography",
      "title": "복채",
      "titleEn": "Karma",
      "year": "2022",
      "role": "Cinematographer",
      "genre": "Mystery, Thriller",
      "runtime": "14min 27sec",
      "posterUrl": "https://drive.google.com/file/d/1GgH61ISIMKwoy3bGsVWxOLQyEwd0DFb-/view?usp=share_link",
      "synopsis": "사람의 운명을 파괴하는 살인자, 사람의 운명을 예측하는 역술가. 정체를 숨긴 두 사람이 철학관에서 만난다. 경찰의 신분으로 위장한 살인자, 살인 사건을 목격한 역술가, 두 사람의 극적인 조우에서 살아남을 사람은 누구인가.",
      "awardsList": [
        {
          "text": "제 28회 부천국제판타스틱영화제 단편경쟁",
          "isFestival": true
        },
        {
          "text": "제 23회 피렌체한국영화제 Shorts부문 상영작",
          "isFestival": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/1sug-Faa5rQb53mJYbiYTfkaBxzcF4xd-/view?usp=sharing",
        "https://drive.google.com/file/d/1o24gd3HPVWBfKrYW2RERc8cJ-81wPJIY/view?usp=sharing",
        "https://drive.google.com/file/d/1pWEZGMzlBDF2f2gPMw9Xcz2Z5ctYNziV/view?usp=sharing",
        "https://drive.google.com/file/d/1fImMEISvFvldXpBgzKMVV0vQrUKTLFF5/view?usp=sharing",
        "https://drive.google.com/file/d/1rbOrBBU8_uvJmyAlZL8XO5xZrcpOlvkw/view?usp=sharing",
        "https://drive.google.com/file/d/1wqNuV1DXpZWgcjfnivSQoKQtP8wya-7g/view?usp=sharing",
        "https://drive.google.com/file/d/1M77GL1c_QeYEt05rP7pRf7pqZpGgFc9Q/view?usp=sharing",
        "https://drive.google.com/file/d/1guf88sC5cszQCVth-Iwskyo_Wh2fJtqi/view?usp=sharing",
        "https://drive.google.com/file/d/1sVre5Q--fjslhCaSCIcXFkT6LyuCvxlg/view?usp=sharing",
        "https://drive.google.com/file/d/1ZFOpsKvSZFQK5WGBn-tJOHwohgVFJJ55/view?usp=sharing"
      ],
      "isPublic": true,
      "sortOrder": 17,
      "isFeaturedOnHome": false
    },
    {
      "id": "c3",
      "category": "Cinematography",
      "title": "노이즈캔슬링",
      "titleEn": "Noise Cancelling",
      "year": "2022",
      "role": "Cinematographer / Editor / DI",
      "genre": "Drama",
      "runtime": "10min 36sec",
      "posterUrl": "https://drive.google.com/file/d/1rohO2hM-ei7WONN9R8-IlJsQWNW67BuX/view?usp=share_link",
      "synopsis": "바깥의 소리로부터 멀어지고 싶었던 지온이 해수를 만나게 되면서, 진정으로 필요한 소리에 대해 깨닫게 되는 이야기",
      "awardsList": [
        {
          "text": "2025 완주 아동권리영화제 우수상 수상",
          "isFestival": true,
          "isAward": true
        }
      ],
      "stillPhotos": [
        "https://drive.google.com/file/d/14Jj_hWypFUk5fOFsPDbv3csb5Cbq4Lz9/view?usp=sharing",
        "https://drive.google.com/file/d/1IRnOBLbKst1RcU89mOOroesiefTQ1LNX/view?usp=sharing",
        "https://drive.google.com/file/d/1Ga9lXJTLbQ2y68D84G6jbiryptQma1iT/view?usp=sharing",
        "https://drive.google.com/file/d/1hLw74mhK5pcyAvBBjd8zmFLJSaxO026r/view?usp=sharing",
        "https://drive.google.com/file/d/1SN5XzjwRD423pNuJFegN4mBT1xGxUWEA/view?usp=sharing",
        "https://drive.google.com/file/d/1AscmxP2fYl36A-DX5l_MN_IwennQCBM4/view?usp=sharing",
        "https://drive.google.com/file/d/1wy8HdXrWEkTC37PlXsPHI9qfExJ3owvC/view?usp=sharing",
        "https://drive.google.com/file/d/1-hyRB2-eCdfQOEPiValNEWEdAZlV0eou/view?usp=sharing",
        "https://drive.google.com/file/d/1zD21xpkFcN7U2UpEmheulKxQFBd6JyA9/view?usp=sharing",
        "https://drive.google.com/file/d/1W7VCC5MmtATiwOuL0w0QZHy1obTJK_Bb/view?usp=sharing",
        "https://drive.google.com/file/d/1IjVTVEkvCY2CEQ7BAQ7CZEYdxsuqP_PQ/view?usp=sharing",
        "https://drive.google.com/file/d/16yiJe2xHCIRY1-xhLI5zTRS-VlIUDIBM/view?usp=sharing",
        "https://drive.google.com/file/d/15RdUbWJ3OR-q2kG85T9VjpPOUAxi-pdJ/view?usp=sharing",
        "https://drive.google.com/file/d/1vtzGnO43k2Dk6e2IDg2eDsgrtYoIwAvQ/view?usp=sharing"
      ],
      "isPublic": true,
      "sortOrder": 18,
      "isFeaturedOnHome": false
    },
    {
      "id": "c4",
      "category": "Cinematography",
      "title": "MAN IN DRESS",
      "year": "2022",
      "role": "Cinematographer / Editor / DI",
      "genre": "Fashion",
      "runtime": "3min 46sec",
      "aspectRatio": "2.35:1",
      "posterUrl": "https://drive.google.com/file/d/1kDLa4Rcl67_PZpmwZFKBtpcNQR9r8aPt/view?usp=share_link",
      "synopsis": "MAN IN DRESS",
      "stillPhotos": [
        "https://drive.google.com/file/d/1rbf2t_TRe_PySb40vfdmBGNPYNJthnxP/view?usp=sharing",
        "https://drive.google.com/file/d/14TICZe2yvLCdHCM_j0Jv8X6INEHTOQMq/view?usp=sharing",
        "https://drive.google.com/file/d/11co9Izsyy8gJvsT5lOhz5X90WeVtrqhF/view?usp=sharing",
        "https://drive.google.com/file/d/1KwpLGyZkllRRR79rtK8DBfQo1T8kuB2z/view?usp=sharing",
        "https://drive.google.com/file/d/1_-qrRcHC677_kOKHXc7bE-RiSXK8oCVP/view?usp=sharing",
        "https://drive.google.com/file/d/1J_xa48r2OVOEdFyVAOY1w8pIwEaXM0Bm/view?usp=sharing",
        "https://drive.google.com/file/d/1zmT3O4SrDRE6dXqwXLwapyJjgg2PnwQU/view?usp=sharing"
      ],
      "isPublic": true,
      "sortOrder": 19,
      "isFeaturedOnHome": false
    },
    {
      "id": "exp1",
      "category": "Commercial",
      "title": "잇더컴퍼니, 맘마레시피",
      "year": "2023-2025",
      "role": "Content Producer",
      "link": "https://www.youtube.com/@남궁건-광고-포폴/shorts",
      "posterUrl": "https://drive.google.com/file/d/1Ohj8qOpxMwhCX9vWOa9UWSA9XiH7JH39/view?usp=share_link",
      "awardsList": [
        "2023. 09 ~ 2025. 07",
        "광고, 인스타 기획, 촬영, 편집"
      ],
      "isPublic": true,
      "sortOrder": 20,
      "isFeaturedOnHome": false
    },
    {
      "id": "p1",
      "category": "AD & Producing",
      "title": "방문",
      "year": "2025",
      "role": "Assistant Director",
      "awardsList": [
        {
          "text": "2025 부산국제영화제 Community Biff",
          "isFestival": true
        },
        "CJENM&영상원 30주년 기념"
      ],
      "isPublic": true,
      "sortOrder": 21,
      "isFeaturedOnHome": false
    },
    {
      "id": "p2",
      "category": "AD & Producing",
      "title": "내남자의 브래지어",
      "year": "2024",
      "role": "Assistant Director",
      "awardsList": [
        {
          "text": "2024 부산국제영화제 Community Biff",
          "isFestival": true
        }
      ],
      "isPublic": true,
      "sortOrder": 22,
      "isFeaturedOnHome": false
    },
    {
      "id": "p5",
      "category": "AD & Producing",
      "title": "인공세상의 새로운 아침",
      "year": "2023",
      "role": "Producer",
      "genre": "SF, Drama",
      "awardsList": [
        {
          "text": "제 28회 부산국제영화제 단편경쟁",
          "isFestival": true
        }
      ],
      "isPublic": true,
      "sortOrder": 23,
      "isFeaturedOnHome": false
    },
    {
      "id": "p3",
      "category": "AD & Producing",
      "title": "죽고 싶다 죽이고 싶다",
      "year": "2023",
      "role": "Producer",
      "awardsList": [
        {
          "text": "2024 판타지아국제영화제",
          "isFestival": true
        }
      ],
      "isPublic": true,
      "sortOrder": 24,
      "isFeaturedOnHome": false
    },
    {
      "id": "p4",
      "category": "AD & Producing",
      "title": "그녀의 문제와 불꽃",
      "year": "2019",
      "role": "Assistant Director",
      "genre": "Drama",
      "awardsList": [
        {
          "text": "제 45회 서울독립영화제 단편경쟁",
          "isFestival": true
        }
      ],
      "isPublic": true,
      "sortOrder": 25,
      "isFeaturedOnHome": false
    }
  ]
} as unknown) as PortfolioData;
