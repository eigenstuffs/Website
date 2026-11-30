#!/bin/sh
# Builds the CV and puts the PDF where the site's CV link points.
# Run from the repository root:  sh cv/build.sh
set -e
cd "$(dirname "$0")"
latexmk -xelatex -interaction=nonstopmode -halt-on-error -quiet branden_bohrnsen_cv.tex
cp branden_bohrnsen_cv.pdf ../static/branden_bohrnsen_cv.pdf
latexmk -c -quiet branden_bohrnsen_cv.tex
rm -f branden_bohrnsen_cv.pdf branden_bohrnsen_cv.xdv
echo "Wrote static/branden_bohrnsen_cv.pdf"
