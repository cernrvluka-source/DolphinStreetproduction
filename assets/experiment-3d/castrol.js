/* Case 03 — Castrol / История рекордов. Source: studio gallery, plate 32.
 * Values in mm and the blank reverse are visual estimates, not print specs.
 * Reuse: provide a new art factory + edition spec; don't modify hardcover.js.
 */
(function(){
  'use strict';
  window.DSPCastrol = async function (THREE,helpers) {
    const art=await window.DSPCastrolArt(THREE,helpers);
    return window.DSPHardcover.create(THREE,{
      workId:2,title:art.title,note:art.note,materials:art,
      unitsPerMM:.01,
      mm:{width:260,height:210,block:15.2,board:2.55,overhang:2.65,
        joint:7.55,groove:.78,corner:2.28,bevel:.48,gutterRise:21.4,crest:39,underside:.58,release:5.7},
      uv:{front:[0,0,1,1],left:[0,0,1,1],right:[0,0,1,1]},
      ribbon:{width:4.15,tail:17},contact:true,
      motion:{maxDegrees:179.3,rock:.51,seconds:1.55,frameSamples:20},
      view:{pitch:-.632,yaw:-.192,roll:-.317,fit:.903},
      openView:{pitch:-.69,yaw:-.21,roll:-.201,fit:.947},
      stage:{
        ambient:.91,
        beams:[
          [-4.9,6.2,7.6,0xfffcf8,1.26],
          [4.8,-1.7,5.6,0xf6faff,.63],
          [-1.6,3.8,-3.3,0xfffdfb,1.84]
        ]
      }
    });
  };
})();
