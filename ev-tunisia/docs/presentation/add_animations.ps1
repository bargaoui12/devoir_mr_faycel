# Ajoute animations (effets d'entree) + transitions a EV-Tunisia.pptx via PowerPoint COM
# Effets : Fade (titres), Wipe depuis le bas (contenu), Fly In (colonnes)

$path = "C:\Users\barga\ev-tunisia\docs\presentation\EV-Tunisia.pptx"

$fade = 10   # msoAnimEffectFade
$wipe = 22   # msoAnimEffectWipe
$fly  = 2    # msoAnimEffectFly

$trClick = 1   # OnPageClick
$trWith = 2    # WithPrevious

$dirUp = 1     # haut (origine haute)
$dirRight = 2  # droite
$dirDown = 4   # bas  (origine basse -> "Depuis le bas")
$dirLeft = 8   # gauche

function Add-Effect($slide, $index, $effectId, $trigger, $delay, $direction, $duration) {
    $shape = $slide.Shapes.Item($index)
    $eff = $slide.TimeLine.MainSequence.AddEffect($shape, $effectId, 0, $trigger)
    $eff.Timing.TriggerDelayTime = $delay
    if ($duration -gt 0) { $eff.Timing.Duration = $duration }
    if ($direction -ge 0) {
        try { $eff.EffectParameters.Direction = $direction } catch {}
    }
    return $eff
}

$ppt = New-Object -ComObject PowerPoint.Application
try { $ppt.DisplayAlerts = 1 } catch {}
$pres = $ppt.Presentations.Open($path, $false, $false, $false)

$total = $pres.Slides.Count

foreach ($slide in $pres.Slides) {
    $i = $slide.SlideIndex
    $n = $slide.Shapes.Count
    $seq = $slide.TimeLine.MainSequence

    if ($i -eq 1) {
        # Page de titre : apparition automatique, sans clic
        Add-Effect $slide 3 $fade $trWith 0.0 -1 0.6 | Out-Null
        Add-Effect $slide 4 $fade $trWith 0.3 -1 0.6 | Out-Null
        Add-Effect $slide 5 $wipe $trWith 1.3 $dirDown 0.7 | Out-Null
    }
    elseif ($i -eq 12) {
        # Conclusion
        Add-Effect $slide 3 $fade $trWith 0.0 -1 0.6 | Out-Null
        Add-Effect $slide 4 $wipe $trWith 1.0 $dirDown 0.7 | Out-Null
    }
    else {
        # Titre + barre d'accent : automatique a l'entree de la diapo
        Add-Effect $slide 3 $fade $trWith 0.0 -1 0.5 | Out-Null
        Add-Effect $slide 4 $wipe $trWith 0.25 $dirDown 0.5 | Out-Null

        if ($i -in @(3, 8)) {
            # Diapos a cartes KPI : un clic, cartes en cascade puis texte
            $cardsStart = 5
            $cardsEnd = $n - 2
            $delay = 0.15
            $first = $true
            for ($k = $cardsStart; $k -le $cardsEnd; $k += 2) {
                $trig = $trWith
                if ($first) { $trig = $trClick; $first = $false }
                Add-Effect $slide $k $wipe $trig $delay $dirDown 0.55 | Out-Null
                Add-Effect $slide ($k + 1) $wipe $trWith $delay $dirDown 0.55 | Out-Null
                $delay += 0.35
            }
            Add-Effect $slide ($n - 1) $fade $trWith ($delay + 0.2) -1 0.6 | Out-Null
            Add-Effect $slide $n $fade $trWith ($delay + 0.35) -1 0.5 | Out-Null
        }
        elseif ($i -eq 9) {
            # Tableau + note
            Add-Effect $slide 5 $wipe $trClick 0.0 $dirDown 0.8 | Out-Null
            Add-Effect $slide 6 $fade $trWith 0.7 -1 0.5 | Out-Null
            Add-Effect $slide 7 $fade $trWith 0.85 -1 0.5 | Out-Null
        }
        elseif ($i -eq 2) {
            # Liste de puces
            Add-Effect $slide 5 $wipe $trClick 0.0 $dirDown 0.8 | Out-Null
            Add-Effect $slide 6 $fade $trWith 0.8 -1 0.5 | Out-Null
        }
        else {
            # Diapo a deux colonnes : gauche puis droite
            Add-Effect $slide 5 $fly $trClick 0.0 $dirLeft 0.7 | Out-Null
            Add-Effect $slide 6 $fly $trWith 0.5 $dirRight 0.7 | Out-Null
            Add-Effect $slide 7 $fade $trWith 1.2 -1 0.5 | Out-Null
        }
    }

    # Transition douce en fondu entre les diapositives
    try { $slide.SlideShowTransition.AdvanceOnClick = -1 } catch {}
    try { $slide.SlideShowTransition.EntryEffect = 3849 } catch {
        try { $slide.SlideShowTransition.EntryEffect = 1537 } catch {}
    }
}

$pres.Save()
$pres.Close()
$ppt.Quit()

# Verification : relire le fichier et compter les animations
$ppt2 = New-Object -ComObject PowerPoint.Application
$pres2 = $ppt2.Presentations.Open($path, $true, $false, $false)
foreach ($slide in $pres2.Slides) {
    $count = $slide.TimeLine.MainSequence.Count
    $eff = ""
    for ($k = 1; $k -le $count; $k++) {
        $e = $slide.TimeLine.MainSequence.Item($k)
        $eff += "[" + $e.EffectType + "/" + $e.Timing.TriggerType + "] "
    }
    $tr = $slide.SlideShowTransition.EntryEffect
    Write-Output ("Slide " + $slide.SlideIndex + " : " + $count + " animations, transition=" + $tr + " :: " + $eff)
}
$pres2.Close()
$ppt2.Quit()
Write-Output "DONE"
